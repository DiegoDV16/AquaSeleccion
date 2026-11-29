<?php

/**
 * Compatibilidad para solicitudes del flujo anterior ya aprobadas por el Analista.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/historial.php';

requerirPost();
$sesion = requerirRoles(['evaluador']);
$idEvaluador = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);

if ($idEvaluador < 1 || $idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}

try {
    $pdo = obtenerConexion();
    $pdo->beginTransaction();
    $consulta = $pdo->prepare(
        'SELECT s.estadoSolicitudEvaluacion,
                s.idCandidato,
                c.idCargo,
                c.idUsuario AS idUsuarioCandidato,
                r.decision AS decisionAnalista,
                r.preguntasConfirmadas,
                e.transcripcion,
                e.consentimiento,
                e.analisisJson
           FROM solicitudevaluacion s
           INNER JOIN candidato c ON c.idCandidato = s.idCandidato
           LEFT JOIN revision_analista r ON r.idSolicitudEvaluacion = s.idSolicitudEvaluacion
           LEFT JOIN entrevista_solicitud e ON e.idSolicitudEvaluacion = s.idSolicitudEvaluacion
          WHERE s.idSolicitudEvaluacion = :idSolicitud
            AND s.idUsuario = :idEvaluador
          FOR UPDATE'
    );
    $consulta->execute([
        ':idSolicitud' => $idSolicitud,
        ':idEvaluador' => $idEvaluador,
    ]);
    $fila = $consulta->fetch();

    if (!$fila) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'La solicitud no existe o no esta asignada a tu usuario.'], 404);
    }

    if ($fila['estadoSolicitudEvaluacion'] !== 'aprobada_evaluador' || $fila['decisionAnalista'] !== 'aprobada') {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'La solicitud debe estar aprobada por el Analista antes de enviarla a Jefatura.'], 409);
    }

    $preguntasConfirmadas = json_decode((string) ($fila['preguntasConfirmadas'] ?? ''), true);
    if (
        (int) ($fila['consentimiento'] ?? 0) !== 1
        || mb_strlen(trim((string) ($fila['transcripcion'] ?? '')), 'UTF-8') < 30
        || trim((string) ($fila['analisisJson'] ?? '')) === ''
        || !is_array($preguntasConfirmadas)
        || count(array_unique($preguntasConfirmadas)) < 5
    ) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'La entrevista, el analisis y la confirmacion de cinco preguntas deben estar completos.'], 409);
    }

    $actualizar = $pdo->prepare(
        "UPDATE solicitudevaluacion
            SET estadoSolicitudEvaluacion = 'pendiente_jefatura'
          WHERE idSolicitudEvaluacion = :idSolicitud
            AND idUsuario = :idEvaluador
            AND estadoSolicitudEvaluacion = 'aprobada_evaluador'"
    );
    $actualizar->execute([
        ':idSolicitud' => $idSolicitud,
        ':idEvaluador' => $idEvaluador,
    ]);
    if ($actualizar->rowCount() !== 1) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'La solicitud cambio de estado; actualiza la pagina e intenta nuevamente.'], 409);
    }

    registrarHistorial($pdo, [
        'idSolicitud' => (int) $idSolicitud,
        'idCandidato' => (int) $fila['idCandidato'],
        'idCargo' => (int) $fila['idCargo'],
        'tipoGestion' => $fila['idUsuarioCandidato'] === null ? 'externa' : 'interna',
        'accion' => 'Evaluador envio solicitud a Jefatura',
        'detalle' => 'La revision del Analista fue aprobada y el Evaluador remitio la solicitud para decision final.',
        'idUsuario' => $idEvaluador,
        'estado' => 'pendiente_jefatura',
    ]);

    $pdo->commit();
    responder(['ok' => true, 'estado' => 'pendiente_jefatura']);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Error al enviar solicitud a Jefatura: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible enviar la solicitud a Jefatura.'], 500);
}
