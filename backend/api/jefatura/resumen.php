<?php

/**
 * resumen.php
 * POST /backend/api/jefatura/resumen.php
 * Genera un resumen ejecutivo de la solicitud para decision de Jefatura.
 * No recomienda aceptar ni rechazar: ordena evidencia para revision humana.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/consulta_solicitudes.php';
require_once __DIR__ . '/../../helpers/gemini.php';

requerirPost();
$sesion = requerirRoles(['jefatura']);
$idJefatura = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);

if ($idJefatura < 1 || $idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}

try {
    $pdo = obtenerConexion();
    $consulta = $pdo->prepare(
        'SELECT base.*,
                et.transcripcion,
                et.analisisJson,
                et.preguntasSugeridas,
                ra.observaciones AS observacionesAnalista,
                ra.preguntasConfirmadas
           FROM (' . sqlSolicitudes() . ') base
           INNER JOIN entrevista_solicitud et ON et.idSolicitudEvaluacion = base.idSolicitud
           LEFT JOIN revision_analista ra ON ra.idSolicitudEvaluacion = base.idSolicitud
          WHERE base.idSolicitud = :idSolicitud
            AND base.estado = :estado
          LIMIT 1'
    );
    $consulta->execute([
        ':idSolicitud' => $idSolicitud,
        ':estado' => 'pendiente_jefatura',
    ]);
    $fila = $consulta->fetch();

    if (!$fila) {
        responder(['ok' => false, 'mensaje' => 'La solicitud no esta pendiente de decision de Jefatura.'], 409);
    }

    $transcripcion = trim((string) ($fila['transcripcion'] ?? ''));
    if (mb_strlen($transcripcion, 'UTF-8') < 30) {
        responder(['ok' => false, 'mensaje' => 'La solicitud no tiene una transcripcion suficiente para generar el resumen.'], 409);
    }

    $analisis = json_decode((string) ($fila['analisisJson'] ?? ''), true);
    $analisisResumen = is_array($analisis) ? trim((string) ($analisis['resumen'] ?? '')) : '';
    $analisisTexto = $analisisResumen !== '' ? $analisisResumen : 'Sin análisis complementario del Analista.';

    $nombreCandidato = trim(implode(' ', array_filter([
        (string) ($fila['nombres'] ?? ''),
        (string) ($fila['apellidoPaterno'] ?? ''),
        (string) ($fila['apellidoMaterno'] ?? ''),
    ])));

    $prompt = 'Genera un resumen ejecutivo para Jefatura sobre esta evaluación psicolaboral. '
        . 'La Jefatura debe decidir, pero tú no debes recomendar aceptar, rechazar ni avanzar. '
        . 'Ordena la información, cita evidencia textual de la entrevista y marca vacíos. '
        . 'No inventes datos, no infieras edad, género, origen, discapacidad, salud, religión, '
        . 'situación familiar, personalidad, emociones ni otros atributos protegidos. '
        . 'Distingue claramente lo que viene de la entrevista de lo que viene del análisis del Analista. '
        . 'Si falta información, indícalo en informacionFaltante. Devuelve solo JSON.\n\n'
        . 'Candidato: ' . $nombreCandidato . "\n"
        . 'Cargo: ' . (string) ($fila['cargo'] ?? 'No informado') . "\n"
        . 'Familia de cargo: ' . (string) ($fila['familiaCargo'] ?? 'No informada') . "\n"
        . 'Resultado registrado por el Evaluador: ' . (string) ($fila['resultadoEvaluacion'] ?? 'No registrado') . "\n"
        . 'Observaciones del Evaluador: ' . (string) ($fila['observacionEvaluacion'] ?? 'Sin observaciones') . "\n"
        . 'Comentario de entrevista del Evaluador: ' . (string) ($fila['comentarioEntrevista'] ?? 'Sin comentario') . "\n"
        . 'Observaciones del Analista: ' . (string) ($fila['observacionesAnalista'] ?? 'Sin observaciones') . "\n"
        . 'Resumen del análisis del Analista: ' . $analisisTexto . "\n\n"
        . "Transcripción de la entrevista:\n" . $transcripcion;

    $esquema = [
        'type' => 'OBJECT',
        'properties' => [
            'sintesis' => ['type' => 'STRING'],
            'evidenciasEntrevista' => [
                'type' => 'ARRAY',
                'items' => [
                    'type' => 'OBJECT',
                    'properties' => [
                        'cita' => ['type' => 'STRING'],
                        'marcaTiempo' => ['type' => 'STRING'],
                        'competencia' => ['type' => 'STRING'],
                    ],
                    'required' => ['cita', 'marcaTiempo', 'competencia'],
                ],
            ],
            'fortalezas' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
            'brechas' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
            'puntosVerificar' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
            'informacionFaltante' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
        ],
        'required' => ['sintesis', 'evidenciasEntrevista', 'fortalezas', 'brechas', 'puntosVerificar', 'informacionFaltante'],
    ];

    $resultado = generarJsonGemini([['text' => $prompt]], $esquema);
    $sintesis = trim((string) ($resultado['sintesis'] ?? ''));
    $evidencias = $resultado['evidenciasEntrevista'] ?? null;
    $fortalezas = $resultado['fortalezas'] ?? null;
    $brechas = $resultado['brechas'] ?? null;
    $puntos = $resultado['puntosVerificar'] ?? null;
    $faltantes = $resultado['informacionFaltante'] ?? null;

    if (
        mb_strlen($sintesis, 'UTF-8') < 20
        || mb_strlen($sintesis, 'UTF-8') > 5000
        || !is_array($evidencias) || count($evidencias) > 20
        || !is_array($fortalezas) || count($fortalezas) > 20
        || !is_array($brechas) || count($brechas) > 20
        || !is_array($puntos) || count($puntos) > 20
        || !is_array($faltantes) || count($faltantes) > 20
    ) {
        throw new RuntimeException('Gemini no devolvio un resumen completo y valido.');
    }

    foreach ([$fortalezas, $brechas, $puntos, $faltantes] as $lista) {
        foreach ($lista as $item) {
            if (!is_string($item) || trim($item) === '' || mb_strlen($item, 'UTF-8') > 1000) {
                throw new RuntimeException('El resumen contiene elementos incompletos.');
            }
        }
    }

    foreach ($evidencias as $evidencia) {
        if (
            !is_array($evidencia)
            || !is_string($evidencia['cita'] ?? null)
            || !is_string($evidencia['marcaTiempo'] ?? null)
            || !is_string($evidencia['competencia'] ?? null)
            || trim($evidencia['cita']) === ''
            || mb_strlen($evidencia['cita'], 'UTF-8') > 2000
        ) {
            throw new RuntimeException('El resumen contiene evidencias incompletas.');
        }
    }

    $resumen = [
        'sintesis' => $sintesis,
        'evidenciasEntrevista' => $evidencias,
        'fortalezas' => $fortalezas,
        'brechas' => $brechas,
        'puntosVerificar' => $puntos,
        'informacionFaltante' => $faltantes,
        'aviso' => 'Resumen generado por IA. La decisión final corresponde a Jefatura.',
    ];
    $resumenJson = json_encode($resumen, JSON_UNESCAPED_UNICODE);
    if ($resumenJson === false) {
        throw new RuntimeException('No se pudo preparar el resumen para guardarlo.');
    }

    $guardar = $pdo->prepare(
        'UPDATE entrevista_solicitud
            SET resumenJefatura = :resumen,
                resumenGeneradoEn = NOW(),
                resumenGeneradoPor = :idJefatura
          WHERE idSolicitudEvaluacion = :idSolicitud'
    );
    $guardar->execute([
        ':resumen' => $resumenJson,
        ':idJefatura' => $idJefatura,
        ':idSolicitud' => $idSolicitud,
    ]);

    responder([
        'ok' => true,
        'mensaje' => 'Resumen ejecutivo generado. Revisalo antes de decidir.',
        'resumen' => $resumen,
    ]);
} catch (PDOException $e) {
    error_log('Error al guardar resumen de Jefatura: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible guardar el resumen de Jefatura.'], 500);
} catch (RuntimeException $e) {
    $codigo = str_contains($e->getMessage(), 'GEMINI_API_KEY') ? 503 : 502;
    error_log('Error Gemini al generar resumen de Jefatura: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => $e->getMessage()], $codigo);
}
