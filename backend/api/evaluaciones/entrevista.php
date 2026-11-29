<?php

/**
 * Devuelve la transcripcion y metadatos de una entrevista segun el rol.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';

requerirPost();
$sesion = requerirRoles(['evaluador', 'analista', 'jefatura']);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);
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
        'SELECT e.nombreOriginal,
                e.tipoMime,
                e.tamanioBytes,
                e.segmentos,
                e.transcripcion,
                e.hablantePostulante,
                e.consentimiento,
                e.analisisJson,
                e.preguntasSugeridas,
                e.criteriosAnalisis
           FROM solicitudevaluacion s
           LEFT JOIN entrevista_solicitud e ON e.idSolicitudEvaluacion = s.idSolicitudEvaluacion
          WHERE s.idSolicitudEvaluacion = :idSolicitud'
            . $condicionRol
            . ' LIMIT 1'
    );
    $consulta->execute($parametros);
    $fila = $consulta->fetch();

    if (!$fila) {
        responder(['ok' => false, 'mensaje' => 'La solicitud no existe o no tienes acceso a ella.'], 404);
    }

    $segmentos = json_decode((string) ($fila['segmentos'] ?? ''), true);
    $analisis = json_decode((string) ($fila['analisisJson'] ?? ''), true);
    $preguntas = json_decode((string) ($fila['preguntasSugeridas'] ?? ''), true);

    responder([
        'ok' => true,
        'entrevista' => empty($fila['tipoMime']) ? null : [
            'nombreArchivo' => (string) $fila['nombreOriginal'],
            'tipoMime' => (string) $fila['tipoMime'],
            'tamanioBytes' => (int) $fila['tamanioBytes'],
            'segmentos' => is_array($segmentos) ? $segmentos : [],
            'transcripcion' => (string) ($fila['transcripcion'] ?? ''),
            'hablantePostulante' => (string) ($fila['hablantePostulante'] ?? ''),
            'consentimiento' => (bool) $fila['consentimiento'],
            'analisis' => is_array($analisis) ? $analisis : null,
            'preguntasSugeridas' => is_array($preguntas) ? $preguntas : [],
            'criterios' => (string) ($fila['criteriosAnalisis'] ?? ''),
        ],
    ]);
} catch (PDOException $e) {
    error_log('Error al obtener entrevista: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible obtener la entrevista.'], 500);
}
