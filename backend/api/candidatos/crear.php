<?php

/**
 * crear.php
 * POST /backend/api/candidatos/crear.php
 * Registra una postulacion interna creada por el Analista o el Administrador.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/validacion_candidato.php';
require_once __DIR__ . '/../../helpers/archivo_cv.php';
require_once __DIR__ . '/../../helpers/drive_cv.php';
require_once __DIR__ . '/../../helpers/mailer.php';

requerirPost();
$sesion = requerirRoles(['analista', 'administrador']);

$idUsuario = (int) ($sesion['id'] ?? 0);

if ($idUsuario <= 0) {
    responder(['ok' => false, 'mensaje' => 'No se pudo identificar al usuario de la sesion.'], 401);
}

function responderTemprano(array $datos, int $codigo = 200): void
{
    ignore_user_abort(true);
    $cuerpo = json_encode($datos, JSON_UNESCAPED_UNICODE);

    http_response_code($codigo);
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

$idTrabajador = filter_var($_POST['idTrabajador'] ?? null, FILTER_VALIDATE_INT);
$idTrabajador = $idTrabajador !== false && $idTrabajador > 0 ? (int) $idTrabajador : null;
$datosEntrada = $_POST;

if ($idTrabajador !== null) {
    $pdoTrabajador = obtenerConexion();
    $consultaTrabajador = $pdoTrabajador->prepare(
        "SELECT nombres, apellidoPaterno, apellidoMaterno, correo, telefono
           FROM trabajador
          WHERE idTrabajador = :idTrabajador AND estado = 'activo'
          LIMIT 1"
    );
    $consultaTrabajador->execute([':idTrabajador' => $idTrabajador]);
    $trabajador = $consultaTrabajador->fetch();

    if (!$trabajador) {
        responder(['ok' => false, 'mensaje' => 'El trabajador seleccionado no existe o no esta activo.'], 404);
    }

    $datosEntrada = [
        'nombres' => $trabajador['nombres'],
        'apellidoPaterno' => $trabajador['apellidoPaterno'],
        'apellidoMaterno' => $trabajador['apellidoMaterno'],
        'correo' => $trabajador['correo'],
        'telefono' => $trabajador['telefono'],
        'idCargo' => $_POST['idCargo'] ?? null,
        'idFamiliaCargo' => $_POST['idFamiliaCargo'] ?? null,
        'observaciones' => $_POST['observaciones'] ?? '',
    ];
}

$validacion = validarDatosCandidato($datosEntrada);

if (!$validacion['ok']) {
    responder(['ok' => false, 'mensaje' => $validacion['mensaje']], 400);
}

$datos = $validacion['datos'];
$rutaCv = null;
$rutaCvFinal = null;

try {
    $pdo = obtenerConexion();

    if (!cargoPerteneceAFamilia($pdo, $datos['idCargo'], $datos['idFamiliaCargo'])) {
        responder(['ok' => false, 'mensaje' => 'El cargo seleccionado no pertenece a la familia indicada.'], 400);
    }

    $consultaCargo = $pdo->prepare('SELECT cargo FROM cargo WHERE idCargo = :idCargo LIMIT 1');
    $consultaCargo->execute([':idCargo' => $datos['idCargo']]);
    $nombreCargo = trim((string) $consultaCargo->fetchColumn());

    $codigoSeguimiento = 'AQ-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(4)));
    $carpetaPostulacion = 'uploads/postulaciones/' . $codigoSeguimiento;
    $directorioPostulacion = __DIR__ . '/../../' . $carpetaPostulacion;

    if (!is_dir($directorioPostulacion) && !mkdir($directorioPostulacion, 0750, true) && !is_dir($directorioPostulacion)) {
        throw new RuntimeException('No se pudo preparar la carpeta privada de la postulacion.');
    }

    $rutaCv = guardarCurriculum($_FILES['curriculumCv'] ?? []);
    $rutaCvFinal = $rutaCv;
    $extensionCv = '';
    $mimeCv = '';

    if ($rutaCv !== null) {
        $extensionCv = strtolower(pathinfo($rutaCv, PATHINFO_EXTENSION));
        $origenCv = __DIR__ . '/../../' . $rutaCv;
        $nombreCv = bin2hex(random_bytes(16)) . '.' . $extensionCv;
        $destinoCv = $directorioPostulacion . DIRECTORY_SEPARATOR . $nombreCv;

        if (!rename($origenCv, $destinoCv)) {
            throw new RuntimeException('No se pudo mover el curriculum a la carpeta privada.');
        }

        $rutaCvFinal = $carpetaPostulacion . '/' . $nombreCv;
        $mimeCv = strtolower((new finfo(FILEINFO_MIME_TYPE))->file($destinoCv) ?: '');
    }

    $pdo->beginTransaction();

    $consulta = $pdo->prepare(
        'INSERT INTO candidato
            (idUsuario, idTrabajador, codigoSeguimiento, carpetaPostulacion, idCargo, nombres, apellidoPaterno, apellidoMaterno, correo, telefono, curriculumCv, fechaSolicitud, observaciones)
         VALUES
            (:idUsuario, :idTrabajador, :codigoSeguimiento, :carpetaPostulacion, :idCargo, :nombres, :apellidoPaterno, :apellidoMaterno, :correo, :telefono, :curriculumCv, CURDATE(), :observaciones)'
    );

    $consulta->execute([
        ':idUsuario' => $idUsuario,
        ':idTrabajador' => $idTrabajador,
        ':codigoSeguimiento' => $codigoSeguimiento,
        ':carpetaPostulacion' => $carpetaPostulacion,
        ':idCargo' => $datos['idCargo'],
        ':nombres' => $datos['nombres'],
        ':apellidoPaterno' => $datos['apellidoPaterno'],
        ':apellidoMaterno' => $datos['apellidoMaterno'],
        ':correo' => $datos['correo'],
        ':telefono' => $datos['telefono'],
        ':curriculumCv' => $rutaCvFinal,
        ':observaciones' => $datos['observaciones'],
    ]);

    $idCandidato = (int) $pdo->lastInsertId();

    if ($idCandidato <= 0) {
        throw new RuntimeException('La base de datos no devolvio el identificador del candidato.');
    }

    $pdo->commit();

    responderTemprano([
        'ok' => true,
        'mensaje' => 'Postulacion interna registrada correctamente.',
        'idCandidato' => $idCandidato,
        'idTrabajador' => $idTrabajador,
        'codigoSeguimiento' => $codigoSeguimiento,
        'carpetaPostulacion' => $carpetaPostulacion,
    ], 201);

    if ($rutaCvFinal !== null && $extensionCv !== '') {
        try {
            $nombreCarpetaDrive = nombreSeguroDrive(trim($datos['nombres'] . ' ' . $datos['apellidoPaterno'] . ' ' . $datos['apellidoMaterno']));
            subirCvADrive(
                __DIR__ . '/../../' . $rutaCvFinal,
                $nombreCarpetaDrive,
                'CV_' . $codigoSeguimiento . '.' . $extensionCv,
                $mimeCv
            );
            error_log('CV interno enviado a Drive: carpeta "' . $nombreCarpetaDrive . '", archivo CV_' . $codigoSeguimiento . '.' . $extensionCv);
        } catch (Throwable $errorDrive) {
            error_log('No se pudo enviar el CV interno a Drive para ' . $codigoSeguimiento . ': ' . $errorDrive->getMessage());
        }
    }

    try {
        notificarConfirmacionPostulante([
            'nombres' => $datos['nombres'],
            'apellidoPaterno' => $datos['apellidoPaterno'],
            'apellidoMaterno' => $datos['apellidoMaterno'],
            'correo' => $datos['correo'],
            'cargo' => $nombreCargo,
            'oferta' => '',
            'codigoSeguimiento' => $codigoSeguimiento,
            'esInterna' => true,
        ]);
    } catch (Throwable $errorCorreo) {
        error_log('No se pudo enviar la confirmacion interna al postulante: ' . $errorCorreo->getMessage());
    }

    exit;
} catch (InvalidArgumentException $e) {
    if ($rutaCvFinal !== null) {
        @unlink(__DIR__ . '/../../' . $rutaCvFinal);
    } else {
        eliminarCurriculum($rutaCv);
    }
    responder(['ok' => false, 'mensaje' => $e->getMessage()], 400);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($rutaCvFinal !== null) {
        @unlink(__DIR__ . '/../../' . $rutaCvFinal);
    } else {
        eliminarCurriculum($rutaCv);
    }
    error_log('Error al crear candidato: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible registrar la postulacion interna.'], 500);
} catch (RuntimeException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($rutaCvFinal !== null) {
        @unlink(__DIR__ . '/../../' . $rutaCvFinal);
    } else {
        eliminarCurriculum($rutaCv);
    }
    error_log('Error al crear candidato: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible registrar la postulacion interna.'], 500);
}
