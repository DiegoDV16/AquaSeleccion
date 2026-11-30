<?php

/**
 * Lista evaluaciones enviadas directamente por el Evaluador para decision final.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/consulta_solicitudes.php';
require_once __DIR__ . '/../../helpers/mapeos.php';

requerirPost();
requerirRoles(['jefatura']);

try {
    $pdo = obtenerConexion();
    $sql = 'SELECT base.*,
                   et.analisisJson AS analisisEntrevista,
                   et.preguntasSugeridas,
                   et.nombreOriginal,
                   et.tipoMime,
                   et.transcripcion,
                   et.resumenJefatura,
                   et.resumenGeneradoEn,
                   ra.preguntasConfirmadas,
                   ra.observaciones AS observacionesAnalista
              FROM (' . sqlSolicitudes() . ') base
              INNER JOIN entrevista_solicitud et ON et.idSolicitudEvaluacion = base.idSolicitud
              LEFT JOIN revision_analista ra ON ra.idSolicitudEvaluacion = base.idSolicitud
             WHERE base.estado = :estado
             ORDER BY base.fechaAsignacion ASC, base.idSolicitud ASC';
    $consulta = $pdo->prepare($sql);
    $consulta->execute([':estado' => 'pendiente_jefatura']);
    $solicitudes = [];

    foreach ($consulta->fetchAll() as $fila) {
        $solicitud = normalizarSolicitud($fila);
        $solicitud['analisis'] = json_decode((string) ($fila['analisisEntrevista'] ?? ''), true);
        $solicitud['preguntasSugeridas'] = json_decode((string) ($fila['preguntasSugeridas'] ?? ''), true) ?: [];
        $solicitud['preguntasConfirmadas'] = json_decode((string) ($fila['preguntasConfirmadas'] ?? ''), true) ?: [];
        $solicitud['observacionAnalista'] = (string) ($fila['observacionesAnalista'] ?? '');
        $solicitud['nombreAudio'] = (string) ($fila['nombreOriginal'] ?? '');
        $solicitud['tipoMime'] = (string) ($fila['tipoMime'] ?? '');
        $solicitud['transcripcion'] = (string) ($fila['transcripcion'] ?? '');
        $solicitud['resumenJefatura'] = json_decode((string) ($fila['resumenJefatura'] ?? ''), true) ?: null;
        $solicitud['resumenGeneradoEn'] = (string) ($fila['resumenGeneradoEn'] ?? '');
        $solicitudes[] = $solicitud;
    }

    responder(['ok' => true, 'solicitudes' => $solicitudes]);
} catch (PDOException $e) {
    error_log('Error al listar solicitudes pendientes de Jefatura: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible obtener las solicitudes para decision.'], 500);
}
