<?php

/**
 * Entrega la grabacion privada solo a los roles autorizados para la solicitud.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/entrevista.php';

$sesion = requerirRoles(['evaluador', 'analista', 'jefatura']);
$idSolicitud = filter_input(INPUT_GET, 'idSolicitud', FILTER_VALIDATE_INT);
$rol = (string) ($sesion['rol_id'] ?? '');

if ($idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}

try {
    $pdo = obtenerConexion();
    $condicionRol = '';
    $parametros = [':idSolicitud' => $idSolicitud];
    if ($rol === 'evaluador') {
        $condicionRol = ' AND s.idUsuario = :idUsuario';
        $parametros[':idUsuario'] = (int) ($sesion['id'] ?? 0);
    } elseif ($rol === 'analista') {
        $condicionRol = " AND s.estadoSolicitudEvaluacion IN
            ('pendiente_analista', 'devuelta_evaluador', 'aprobada_evaluador', 'pendiente_jefatura', 'seleccionado', 'rechazado', 'rechazada_analista')";
    } else {
        $condicionRol = " AND s.estadoSolicitudEvaluacion IN
            ('pendiente_jefatura', 'seleccionado', 'rechazado')";
    }

    $consulta = $pdo->prepare(
        'SELECT e.rutaAudio, e.tipoMime, e.nombreOriginal
           FROM solicitudevaluacion s
           INNER JOIN entrevista_solicitud e ON e.idSolicitudEvaluacion = s.idSolicitudEvaluacion
          WHERE s.idSolicitudEvaluacion = :idSolicitud'
            . $condicionRol
            . ' LIMIT 1'
    );
    $consulta->execute($parametros);
    $fila = $consulta->fetch();

    if (!$fila) {
        responder(['ok' => false, 'mensaje' => 'La grabacion no existe o no tienes acceso a ella.'], 404);
    }

    $ruta = rutaAudioEntrevista((string) $fila['rutaAudio']);
    $nombre = preg_replace('/[^a-zA-Z0-9._-]/', '_', (string) $fila['nombreOriginal']) ?: 'entrevista';

    header('Content-Type: ' . $fila['tipoMime']);
    header('Content-Length: ' . filesize($ruta));
    header('Content-Disposition: inline; filename="' . $nombre . '"');
    header('Cache-Control: private, no-store');
    header('X-Content-Type-Options: nosniff');
    readfile($ruta);
    exit;
} catch (PDOException $e) {
    error_log('Error al descargar audio de entrevista: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible acceder a la grabacion.'], 500);
} catch (RuntimeException $e) {
    responder(['ok' => false, 'mensaje' => $e->getMessage()], 404);
}
