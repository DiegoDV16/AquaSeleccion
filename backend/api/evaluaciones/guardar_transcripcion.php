<?php

/**
 * Persiste la transcripcion del hablante que el Evaluador identifico.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/entrevista.php';
require_once __DIR__ . '/../../helpers/expediente.php';

requerirPost();
$sesion = requerirRoles(['evaluador']);
$idEvaluador = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);
$hablante = trim((string) ($_POST['hablante'] ?? ''));
$transcripcionEntrada = $_POST['transcripcion'] ?? null;

if ($idSolicitud === false || $idSolicitud < 1 || $idEvaluador < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}

if (!is_string($transcripcionEntrada)) {
    responder(['ok' => false, 'mensaje' => 'La transcripcion no tiene un formato valido.'], 400);
}

$transcripcion = trim($transcripcionEntrada);
if ($hablante === '' || mb_strlen($hablante, 'UTF-8') > 40) {
    responder(['ok' => false, 'mensaje' => 'Selecciona el hablante que corresponde al postulante.'], 400);
}

if (mb_strlen($transcripcion, 'UTF-8') < 30 || mb_strlen($transcripcion, 'UTF-8') > 80000) {
    responder(['ok' => false, 'mensaje' => 'La transcripcion debe tener entre 30 y 80.000 caracteres.'], 400);
}

try {
    $pdo = obtenerConexion();
    $pdo->beginTransaction();
    $disponible = $pdo->prepare(
        "SELECT e.idSolicitudEvaluacion
           FROM entrevista_solicitud e
           INNER JOIN solicitudevaluacion s ON s.idSolicitudEvaluacion = e.idSolicitudEvaluacion
          WHERE e.idSolicitudEvaluacion = :idSolicitud
            AND s.idUsuario = :idEvaluador
            AND s.estadoSolicitudEvaluacion IN ('pendiente', 'en_proceso', 'devuelta_evaluador')
            AND e.consentimiento = 1
            AND e.segmentos IS NOT NULL
          FOR UPDATE"
    );
    $disponible->execute([
        ':idSolicitud' => $idSolicitud,
        ':idEvaluador' => $idEvaluador,
    ]);
    if (!$disponible->fetchColumn()) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'Primero transcribe un audio consentido de una solicitud editable.'], 409);
    }

    $actualizar = $pdo->prepare(
        "UPDATE entrevista_solicitud e
            SET e.hablantePostulante = :hablante,
                e.transcripcion = :transcripcion,
                e.analisisJson = NULL,
                e.preguntasSugeridas = NULL
          WHERE e.idSolicitudEvaluacion = :idSolicitud
            AND e.consentimiento = 1"
    );
    $actualizar->execute([
        ':hablante' => $hablante,
        ':transcripcion' => $transcripcion,
        ':idSolicitud' => $idSolicitud,
    ]);

    $candidato = $pdo->prepare(
        'SELECT idCandidato FROM solicitudevaluacion WHERE idSolicitudEvaluacion = :idSolicitud LIMIT 1'
    );
    $candidato->execute([':idSolicitud' => $idSolicitud]);
    guardarArchivoExpediente(
        $pdo,
        (int) $candidato->fetchColumn(),
        'transcripcion-SOL-' . str_pad((string) $idSolicitud, 4, '0', STR_PAD_LEFT) . '.txt',
        $transcripcion
    );

    $pdo->commit();
    responder(['ok' => true, 'mensaje' => 'Transcripcion guardada para la revision del Analista.']);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Error al guardar transcripcion de entrevista: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible guardar la transcripcion.'], 500);
}
