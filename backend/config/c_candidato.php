<?php

declare(strict_types=1);

require_once __DIR__ . '/conexion.php';
require_once __DIR__ . '/sesion.php';
require_once __DIR__ . '/../helpers/mailer.php';
require_once __DIR__ . '/../helpers/drive_cv.php';

/**
 * Responde siempre en JSON para que el formulario publico pueda mostrar el
 * resultado en un modal, sin redirecciones ni alertas del navegador.
 */
function responder(int $estado, string $mensaje, array $extra = []): void
{
    http_response_code($estado);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'ok' => $estado >= 200 && $estado < 300,
        'mensaje' => $mensaje,
        ...$extra,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

function responderTemprano(int $estado, string $mensaje, array $extra = []): void
{
    ignore_user_abort(true);
    $cuerpo = json_encode([
        'ok' => $estado >= 200 && $estado < 300,
        'mensaje' => $mensaje,
        ...$extra,
    ], JSON_UNESCAPED_UNICODE);

    http_response_code($estado);
    header('Content-Type: application/json; charset=utf-8');
    header('Content-Length: ' . strlen($cuerpo));
    echo $cuerpo;

    while (ob_get_level() > 0) {
        ob_end_flush();
    }
    flush();

    if (session_status() === PHP_SESSION_ACTIVE) {
        session_write_close();
    }
}

set_error_handler(static function (int $nivel, string $mensaje, string $archivo, int $linea): bool {
    if (!(error_reporting() & $nivel)) {
        return false;
    }

    throw new ErrorException($mensaje, 0, $nivel, $archivo, $linea);
});

$destinoCv = null;

try {
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(405, 'No se pudo enviar el formulario. Vuelve a la página de postulación e inténtalo nuevamente.');
}

$nombres = trim($_POST['nombres'] ?? '');
$apellidoPaterno = trim($_POST['apellidoPaterno'] ?? '');
$apellidoMaterno = trim($_POST['apellidoMaterno'] ?? '');
$correo = trim($_POST['correo'] ?? '');
$telefono = trim($_POST['telefono'] ?? '');
$observaciones = trim($_POST['observaciones'] ?? '');
$idFamiliaCargo = filter_var($_POST['idFamiliaCargo'] ?? '', FILTER_VALIDATE_INT);
$idCargo = filter_var($_POST['idCargo'] ?? '', FILTER_VALIDATE_INT);
$idOferta = filter_var($_POST['idOferta'] ?? '', FILTER_VALIDATE_INT);
$idOferta = $idOferta !== false && $idOferta !== null && $idOferta > 0 ? (int) $idOferta : null;
$autorizacion = trim($_POST['autorizacion'] ?? '');
$idUsuarioSolicitado = filter_var($_POST['idUsuario'] ?? '', FILTER_VALIDATE_INT);
$idUsuario = null;
$ofertaSeleccionada = null;

if ($idUsuarioSolicitado !== false && $idUsuarioSolicitado > 0) {
    $sesion = usuarioAutenticado();

    if ($sesion === null || ($sesion['rol_id'] ?? null) !== 'administrador') {
        responder(403, 'No tienes permisos para registrar una postulación interna.');
    }

    $idUsuario = (int) ($sesion['id'] ?? 0);
    if ($idUsuario <= 0) {
        responder(401, 'No se pudo identificar al usuario administrador.');
    }
}

if (
    empty($nombres)
    || empty($apellidoPaterno)
    || empty($apellidoMaterno)
    || empty($correo)
    || empty($telefono)
    || empty($idFamiliaCargo)
    || empty($idCargo)
    || ($idUsuario === null && empty($autorizacion))
) {
    responder(400, 'Completa todos los campos obligatorios y acepta el consentimiento para continuar.');
}

$archivo = $_FILES['curriculumCv'] ?? null;
if (
    !is_array($archivo)
    || !isset($archivo['error'], $archivo['name'], $archivo['tmp_name'], $archivo['size'])
    || $archivo['error'] !== UPLOAD_ERR_OK
) {
    responder(400, 'Adjunta tu currículum antes de enviar la postulación.');
}

if (mb_strlen($nombres, 'UTF-8') > 50) {
    responder(400, 'El nombre no puede superar los 50 caracteres.');
}
if (mb_strlen($apellidoPaterno, 'UTF-8') > 25) {
    responder(400, 'El apellido paterno no puede superar los 25 caracteres.');
}
if (mb_strlen($apellidoMaterno, 'UTF-8') > 25) {
    responder(400, 'El apellido materno no puede superar los 25 caracteres.');
}
if (mb_strlen($correo, 'UTF-8') > 50) {
    responder(400, 'El correo no puede superar los 50 caracteres.');
}
if (mb_strlen($telefono, 'UTF-8') > 15) {
    responder(400, 'El teléfono no puede superar los 15 caracteres.');
}
if (mb_strlen($observaciones, 'UTF-8') > 500) {
    responder(400, 'Las observaciones no pueden superar los 500 caracteres.');
}

if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
    responder(400, 'Revisa el correo electrónico; el formato ingresado no parece válido.');
}

if ($idFamiliaCargo === false || $idFamiliaCargo < 1 || $idCargo === false || $idCargo < 1) {
    responder(400, 'Selecciona una familia y un cargo válidos para tu postulación.');
}

$pdo = obtenerConexion();

if ($idOferta !== null) {
    $consultaOferta = $pdo->prepare(
        "SELECT o.idCargo, c.idFamiliaCargo, o.codigo, o.titulo
           FROM oferta o
           INNER JOIN cargo c ON c.idCargo = o.idCargo
          WHERE o.idOferta = :idOferta
            AND o.estado = 'publicada'
            AND (o.fechaCierre IS NULL OR o.fechaCierre >= CURDATE())
          LIMIT 1"
    );
    $consultaOferta->execute([':idOferta' => $idOferta]);
    $ofertaSeleccionada = $consultaOferta->fetch();

    if (!$ofertaSeleccionada) {
        responder(409, 'La oferta ya no esta disponible para postulaciones.');
    }

    $idCargo = (int) $ofertaSeleccionada['idCargo'];
    $idFamiliaCargo = (int) $ofertaSeleccionada['idFamiliaCargo'];
}

$consultaCargo = $pdo->prepare(
    'SELECT c.cargo, fc.familiaCargo AS familia
       FROM cargo c
       INNER JOIN familiacargo fc ON fc.idFamiliaCargo = c.idFamiliaCargo
      WHERE c.idCargo = :idCargo
        AND c.idFamiliaCargo = :idFamiliaCargo
      LIMIT 1'
);
$consultaCargo->execute([
    'idCargo' => $idCargo,
    'idFamiliaCargo' => $idFamiliaCargo,
]);
$cargoInfo = $consultaCargo->fetch();
if (!$cargoInfo) {
    responder(400, 'El cargo seleccionado no está disponible en esa familia. Vuelve a elegirlo.');
}

$codigoSeguimiento = 'AQ-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(4)));
$carpetaPostulacion = 'uploads/postulaciones/' . $codigoSeguimiento;
$directorioCv = __DIR__ . '/../' . $carpetaPostulacion;
if (!is_dir($directorioCv) && !mkdir($directorioCv, 0750, true) && !is_dir($directorioCv)) {
    responder(500, 'No se pudo preparar el almacenamiento del currículum. Inténtalo más tarde.');
}

$extensionCv = strtolower(pathinfo($archivo['name'], PATHINFO_EXTENSION));
$mimeCv = strtolower((new finfo(FILEINFO_MIME_TYPE))->file($archivo['tmp_name']));
$tiposCvPermitidos = [
    'pdf' => ['application/pdf'],
    'doc' => ['application/msword', 'application/x-ole-storage', 'application/cdfv2'],
    'docx' => [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/zip',
        'application/x-zip-compressed',
    ],
];

if (
    !isset($tiposCvPermitidos[$extensionCv])
    || !in_array($mimeCv, $tiposCvPermitidos[$extensionCv], true)
) {
    responder(400, 'El currículum debe ser un PDF o un documento Word (.doc o .docx).');
}

if ((int) $archivo['size'] > 5 * 1024 * 1024) {
    responder(400, 'El currículum supera el tamaño máximo de 5 MB.');
}

$nombreCv = bin2hex(random_bytes(16)) . '.' . $extensionCv;
$destinoCv = $directorioCv . DIRECTORY_SEPARATOR . $nombreCv;
if (!move_uploaded_file($archivo['tmp_name'], $destinoCv)) {
    responder(500, 'No se pudo guardar el archivo adjunto. Inténtalo nuevamente.');
}

$rutaCv = $carpetaPostulacion . '/' . $nombreCv;
$fechaSolicitud = date('Y-m-d');

$pdo->beginTransaction();

$stmt = $pdo->prepare(
    'INSERT INTO candidato
        (idUsuario, idOferta, codigoSeguimiento, carpetaPostulacion, idCargo, nombres, apellidoPaterno, apellidoMaterno, correo, telefono, curriculumCv, fechaSolicitud, observaciones)
     VALUES
        (:idUsuario, :idOferta, :codigoSeguimiento, :carpetaPostulacion, :idCargo, :nombres, :apellidoPaterno, :apellidoMaterno, :correo, :telefono, :curriculumCv, :fechaSolicitud, :observaciones)'
);
if ($idUsuario === null) {
    $stmt->bindValue(':idUsuario', null, PDO::PARAM_NULL);
} else {
    $stmt->bindValue(':idUsuario', $idUsuario, PDO::PARAM_INT);
}
if ($idOferta === null) {
    $stmt->bindValue(':idOferta', null, PDO::PARAM_NULL);
} else {
    $stmt->bindValue(':idOferta', $idOferta, PDO::PARAM_INT);
}
$stmt->bindParam(':codigoSeguimiento', $codigoSeguimiento);
$stmt->bindParam(':carpetaPostulacion', $carpetaPostulacion);
$stmt->bindParam(':idCargo', $idCargo, PDO::PARAM_INT);
$stmt->bindParam(':nombres', $nombres);
$stmt->bindParam(':apellidoPaterno', $apellidoPaterno);
$stmt->bindParam(':apellidoMaterno', $apellidoMaterno);
$stmt->bindParam(':correo', $correo);
$stmt->bindParam(':telefono', $telefono);
$stmt->bindParam(':curriculumCv', $rutaCv);
$stmt->bindParam(':fechaSolicitud', $fechaSolicitud);
$stmt->bindParam(':observaciones', $observaciones);
if (!$stmt->execute() || $stmt->rowCount() !== 1) {
    throw new RuntimeException('La base de datos no confirmó la inserción del candidato.');
}

$idCandidato = $pdo->lastInsertId();
if ($idCandidato === false || $idCandidato === '0' || $idCandidato === '') {
    throw new RuntimeException('La base de datos no devolvió el identificador del candidato.');
}

$candidatoDb = $pdo->prepare(
    'SELECT c.nombres,
            c.apellidoPaterno,
            c.apellidoMaterno,
            c.correo,
            c.telefono,
            c.observaciones,
            c.fechaSolicitud,
            ca.cargo,
            fc.familiaCargo
       FROM candidato c
       INNER JOIN cargo ca ON ca.idCargo = c.idCargo
       INNER JOIN familiacargo fc ON fc.idFamiliaCargo = ca.idFamiliaCargo
      WHERE c.idCandidato = :idCandidato
      LIMIT 1'
);
$candidatoDb->execute([':idCandidato' => $idCandidato]);
$datosCandidato = $candidatoDb->fetch();

if (!$datosCandidato) {
    throw new RuntimeException('No se pudo recuperar la postulación recién creada.');
}

$nombreCarpetaDrive = nombreSeguroDrive(trim($nombres . ' ' . $apellidoPaterno . ' ' . $apellidoMaterno));

$pdo->commit();

if ($idUsuario !== null) {
    responderTemprano(201, 'Postulación interna registrada correctamente.', ['codigoSeguimiento' => $codigoSeguimiento]);
} else {
    responderTemprano(
        201,
        'Tu postulación fue enviada correctamente. Código de seguimiento: ' . $codigoSeguimiento
            . '. El equipo de Personas revisará tus antecedentes.',
        [
            'codigoSeguimiento' => $codigoSeguimiento,
            'idOferta' => $idOferta,
            'carpetaPostulacion' => $carpetaPostulacion,
        ]
    );
}

try {
    subirCvADrive(
        $destinoCv,
        $nombreCarpetaDrive,
        'CV_' . $codigoSeguimiento . '.' . $extensionCv,
        $mimeCv
    );
    error_log('CV enviado a Drive: carpeta "' . $nombreCarpetaDrive . '", archivo CV_' . $codigoSeguimiento . '.' . $extensionCv);
} catch (Throwable $errorDrive) {
    error_log('No se pudo enviar el CV a Drive para ' . $codigoSeguimiento . ': ' . $errorDrive->getMessage());
}

if ($idUsuario !== null) {
    try {
        notificarConfirmacionPostulante([
            'nombres' => (string) $datosCandidato['nombres'],
            'apellidoPaterno' => (string) $datosCandidato['apellidoPaterno'],
            'apellidoMaterno' => (string) $datosCandidato['apellidoMaterno'],
            'correo' => (string) $datosCandidato['correo'],
            'cargo' => (string) $datosCandidato['cargo'],
            'oferta' => '',
            'codigoSeguimiento' => $codigoSeguimiento,
            'esInterna' => true,
        ]);
    } catch (Throwable $errorConfirmacionInterna) {
        error_log('No se pudo enviar la confirmacion interna al postulante: ' . $errorConfirmacionInterna->getMessage());
    }
    exit;
}

try {
    notificarConfirmacionPostulante([
        'nombres' => (string) $datosCandidato['nombres'],
        'apellidoPaterno' => (string) $datosCandidato['apellidoPaterno'],
        'apellidoMaterno' => (string) $datosCandidato['apellidoMaterno'],
        'correo' => (string) $datosCandidato['correo'],
        'cargo' => (string) $datosCandidato['cargo'],
        'oferta' => (string) ($ofertaSeleccionada['titulo'] ?? ''),
        'codigoSeguimiento' => $codigoSeguimiento,
    ]);
} catch (Throwable $errorConfirmacion) {
    error_log('No se pudo enviar la confirmacion al postulante: ' . $errorConfirmacion->getMessage());
}

try {
    $fechaCorreo = DateTimeImmutable::createFromFormat('!Y-m-d', (string) $datosCandidato['fechaSolicitud']);

    notificarNuevaPostulacion($pdo, [
        'idCandidato' => (int) $idCandidato,
        'nombres' => (string) $datosCandidato['nombres'],
        'apellidoPaterno' => (string) $datosCandidato['apellidoPaterno'],
        'apellidoMaterno' => (string) $datosCandidato['apellidoMaterno'],
        'correo' => (string) $datosCandidato['correo'],
        'telefono' => (string) $datosCandidato['telefono'],
        'cargo' => (string) $datosCandidato['cargo'],
        'familia' => (string) $datosCandidato['familiaCargo'],
        'fecha' => $fechaCorreo instanceof DateTimeImmutable ? $fechaCorreo->format('d-m-Y') : date('d-m-Y'),
        'observaciones' => (string) $datosCandidato['observaciones'],
    ]);
} catch (Throwable $errorCorreo) {
    error_log('No se pudo notificar la postulacion al analista: ' . $errorCorreo->getMessage());
}

exit;
} catch (Throwable $e) {
    restore_error_handler();

    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    if ($destinoCv !== null && is_file($destinoCv) && !@unlink($destinoCv)) {
        error_log('No fue posible eliminar el CV tras fallar el registro: ' . $destinoCv);
    }

    error_log($e->getMessage());
    responder(500, 'Ocurrió un problema al registrar tu postulación. Inténtalo nuevamente más tarde.');
}
