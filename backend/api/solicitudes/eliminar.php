<?php

/**
 * Elimina una solicitud que el Evaluador aun no ha enviado como evaluada.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/entrevista.php';

requerirPost();
requerirRoles(['analista']);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);

if ($idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}

try {
    $pdo = obtenerConexion();
    $pdo->beginTransaction();

    $consulta = $pdo->prepare(
        'SELECT s.estadoSolicitudEvaluacion,
                e.rutaAudio
           FROM solicitudevaluacion s
           LEFT JOIN entrevista_solicitud e ON e.idSolicitudEvaluacion = s.idSolicitudEvaluacion
          WHERE s.idSolicitudEvaluacion = :idSolicitud
          FOR UPDATE'
    );
    $consulta->execute([':idSolicitud' => $idSolicitud]);
    $fila = $consulta->fetch();

    if (!$fila) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'La solicitud indicada no existe.'], 404);
    }

    if (!in_array($fila['estadoSolicitudEvaluacion'], ['pendiente', 'en_proceso'], true)) {
        $pdo->rollBack();
        responder([
            'ok' => false,
            'mensaje' => 'No se puede eliminar una solicitud cuya evaluación ya fue enviada por el Evaluador.',
        ], 409);
    }

    $rutaAudio = trim((string) ($fila['rutaAudio'] ?? ''));
    $archivoAudio = $rutaAudio !== '' ? rutaAudioEntrevista($rutaAudio, true) : null;

    $eliminarEvaluacion = $pdo->prepare(
        'DELETE FROM evaluacion
          WHERE idSolicitudEvaluacion = :idSolicitud'
    );
    $eliminarEvaluacion->execute([':idSolicitud' => $idSolicitud]);

    $eliminarSolicitud = $pdo->prepare(
        "DELETE FROM solicitudevaluacion
          WHERE idSolicitudEvaluacion = :idSolicitud
            AND estadoSolicitudEvaluacion IN ('pendiente', 'en_proceso')"
    );
    $eliminarSolicitud->execute([':idSolicitud' => $idSolicitud]);

    if ($eliminarSolicitud->rowCount() !== 1) {
        $pdo->rollBack();
        responder([
            'ok' => false,
            'mensaje' => 'La solicitud cambió de estado y no pudo eliminarse. Actualiza la lista e inténtalo nuevamente.',
        ], 409);
    }

    $pdo->commit();

    $advertencia = null;
    if ($archivoAudio !== null && is_file($archivoAudio) && !unlink($archivoAudio)) {
        error_log('No se pudo eliminar la grabacion de la solicitud ' . $idSolicitud . ': ' . $archivoAudio);
        $advertencia = 'La solicitud fue eliminada, pero no se pudo borrar el archivo de entrevista. Contacta al administrador.';
    }

    responder([
        'ok' => true,
        'mensaje' => 'Solicitud eliminada. El historial de auditoria se conserva.',
        'advertencia' => $advertencia,
    ]);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Error al eliminar solicitud: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible eliminar la solicitud.'], 500);
} catch (RuntimeException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Error al eliminar la solicitud o su grabacion: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No se pudo validar la grabacion asociada; la solicitud no fue eliminada.'], 500);
}
