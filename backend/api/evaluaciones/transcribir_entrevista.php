<?php

/**
 * transcribir_entrevista.php
 * Transcribe y conserva audio consentido de una solicitud asignada.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/gemini.php';

requerirPost();

$limitePost = trim((string) ini_get('post_max_size'));
if (preg_match('/^(\d+(?:\.\d+)?)\s*([KMG])?$/i', $limitePost, $coincidencias)) {
    $multiplicador = match (strtoupper($coincidencias[2] ?? '')) {
        'G' => 1024 * 1024 * 1024,
        'M' => 1024 * 1024,
        'K' => 1024,
        default => 1,
    };
    $tamanoSolicitud = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($tamanoSolicitud > (int) ((float) $coincidencias[1] * $multiplicador)) {
        responder([
            'ok' => false,
            'mensaje' => 'El servidor PHP admite cargas de hasta ' . $limitePost
                . '. Configura post_max_size por encima de 250 MB y reinicia Apache.',
        ], 413);
    }
}

$sesion = requerirRoles(['evaluador']);
$idEvaluador = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);

if ($idEvaluador <= 0) {
    responder(['ok' => false, 'mensaje' => 'No se pudo identificar al evaluador de la sesion.'], 401);
}

if ($idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}

if (($_POST['consentimiento'] ?? '') !== '1') {
    responder(['ok' => false, 'mensaje' => 'Confirma que existe consentimiento explicito antes de procesar el audio.'], 400);
}

$archivo = $_FILES['audio'] ?? null;
if (!is_array($archivo) || !isset($archivo['error']) || $archivo['error'] !== UPLOAD_ERR_OK) {
    $mensaje = ($archivo['error'] ?? null) === UPLOAD_ERR_INI_SIZE
        || ($archivo['error'] ?? null) === UPLOAD_ERR_FORM_SIZE
        ? 'El audio supera el limite de carga configurado en PHP.'
        : 'No se recibio correctamente el archivo de audio.';
    responder(['ok' => false, 'mensaje' => $mensaje], 400);
}

if ((int) ($archivo['size'] ?? 0) < 1 || (int) $archivo['size'] > 250 * 1024 * 1024) {
    responder(['ok' => false, 'mensaje' => 'El audio o video debe pesar como maximo 250 MB.'], 413);
}

$mimesPermitidos = [
    'audio/mpeg' => 'audio/mpeg',
    'audio/mp4' => 'audio/mp4',
    'audio/x-m4a' => 'audio/mp4',
    'audio/wav' => 'audio/wav',
    'audio/x-wav' => 'audio/wav',
    'audio/webm' => 'audio/webm',
    'audio/ogg' => 'audio/ogg',
    'video/mp4' => 'video/mp4',
];
$mimeDetectado = strtolower((new finfo(FILEINFO_MIME_TYPE))->file((string) $archivo['tmp_name']) ?: '');

if (!isset($mimesPermitidos[$mimeDetectado])) {
    responder(['ok' => false, 'mensaje' => 'El audio debe estar en MP3, M4A, WAV, WEBM, OGG o MP4.'], 415);
}
$mime = $mimesPermitidos[$mimeDetectado];

try {
    $pdo = obtenerConexion();
    obtenerSolicitudParaGemini($pdo, $idEvaluador, (int) $idSolicitud);

    $esquema = [
        'type' => 'OBJECT',
        'properties' => [
            'segmentos' => [
                'type' => 'ARRAY',
                'items' => [
                    'type' => 'OBJECT',
                    'properties' => [
                        'hablante' => ['type' => 'STRING'],
                        'marcaTiempo' => ['type' => 'STRING'],
                        'texto' => ['type' => 'STRING'],
                    ],
                    'required' => ['hablante', 'marcaTiempo', 'texto'],
                ],
            ],
        ],
        'required' => ['segmentos'],
    ];
    $prompt = 'Transcribe literalmente la entrevista en español y divide la conversacion en segmentos '
        . 'cortos. Identifica cada voz con etiquetas estables como Hablante 1 y Hablante 2; no adivines '
        . 'nombres ni cual voz corresponde al postulante. Incluye marcas de tiempo aproximadas mm:ss. '
        . 'No infieras emociones, personalidad ni atributos personales. No resumas ni omitas respuestas. '
        . 'Devuelve todos los segmentos en el esquema indicado.';
    $archivoGemini = subirArchivoGemini(
        (string) $archivo['tmp_name'],
        $mime,
        (string) ($archivo['name'] ?? 'entrevista')
    );

    try {
        $resultado = generarJsonGemini([
            ['text' => $prompt],
            [
                'fileData' => [
                    'mimeType' => $mime,
                    'fileUri' => $archivoGemini['uri'],
                ],
            ],
        ], $esquema);
    } finally {
        eliminarArchivoGemini($archivoGemini['name']);
    }

    $segmentos = $resultado['segmentos'] ?? null;

    if (!is_array($segmentos) || count($segmentos) === 0 || count($segmentos) > 500) {
        throw new RuntimeException('Gemini no devolvio segmentos de transcripcion validos.');
    }

    foreach ($segmentos as $segmento) {
        if (
            !is_array($segmento)
            || !is_string($segmento['hablante'] ?? null)
            || !is_string($segmento['texto'] ?? null)
            || trim($segmento['hablante']) === ''
            || trim($segmento['texto']) === ''
            || mb_strlen($segmento['hablante'], 'UTF-8') > 40
            || mb_strlen($segmento['texto'], 'UTF-8') > 2000
        ) {
            throw new RuntimeException('La transcripcion contiene segmentos incompletos.');
        }
    }

    $extensionPorMime = [
        'audio/mpeg' => 'mp3',
        'audio/mp4' => 'm4a',
        'audio/wav' => 'wav',
        'audio/webm' => 'webm',
        'audio/ogg' => 'ogg',
        'video/mp4' => 'mp4',
    ];
    $directorio = __DIR__ . '/../../uploads/entrevistas';
    if (!is_dir($directorio) && !mkdir($directorio, 0700, true) && !is_dir($directorio)) {
        throw new RuntimeException('No se pudo preparar el almacenamiento privado de entrevistas.');
    }

    $nombreGuardado = bin2hex(random_bytes(20)) . '.' . $extensionPorMime[$mime];
    $rutaDestino = $directorio . DIRECTORY_SEPARATOR . $nombreGuardado;
    if (!move_uploaded_file((string) $archivo['tmp_name'], $rutaDestino)) {
        throw new RuntimeException('No se pudo guardar la grabacion para la revision del Analista.');
    }

    $nombreOriginal = (string) preg_replace(
        '/[\x00-\x1F\x7F]/',
        '',
        basename((string) ($archivo['name'] ?? 'entrevista'))
    );
    $nombreOriginal = mb_substr($nombreOriginal ?: 'entrevista', 0, 255, 'UTF-8');
    $segmentosJson = json_encode($segmentos, JSON_UNESCAPED_UNICODE);
    if ($segmentosJson === false) {
        unlink($rutaDestino);
        throw new RuntimeException('No se pudo preparar la transcripcion.');
    }

    try {
        $pdo->beginTransaction();
        $previa = $pdo->prepare(
            'SELECT rutaAudio
               FROM entrevista_solicitud
              WHERE idSolicitudEvaluacion = :idSolicitud
              FOR UPDATE'
        );
        $previa->execute([':idSolicitud' => $idSolicitud]);
        $rutaAnterior = $previa->fetchColumn();

        $guardar = $pdo->prepare(
            'INSERT INTO entrevista_solicitud
                (idSolicitudEvaluacion, rutaAudio, nombreOriginal, tipoMime, tamanioBytes,
                 segmentos, transcripcion, hablantePostulante, consentimiento, analisisJson, preguntasSugeridas)
             VALUES
                (:idSolicitud, :rutaAudio, :nombreOriginal, :tipoMime, :tamanioBytes,
                 :segmentos, NULL, NULL, 1, NULL, NULL)
             ON DUPLICATE KEY UPDATE
                rutaAudio = VALUES(rutaAudio),
                nombreOriginal = VALUES(nombreOriginal),
                tipoMime = VALUES(tipoMime),
                tamanioBytes = VALUES(tamanioBytes),
                segmentos = VALUES(segmentos),
                transcripcion = NULL,
                hablantePostulante = NULL,
                consentimiento = 1,
                analisisJson = NULL,
                preguntasSugeridas = NULL'
        );
        $guardar->execute([
            ':idSolicitud' => $idSolicitud,
            ':rutaAudio' => 'entrevistas/' . $nombreGuardado,
            ':nombreOriginal' => $nombreOriginal,
            ':tipoMime' => $mime,
            ':tamanioBytes' => (int) $archivo['size'],
            ':segmentos' => $segmentosJson,
        ]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        unlink($rutaDestino);
        throw $e;
    }

    if (is_string($rutaAnterior) && preg_match('/^entrevistas\/[a-f0-9]{40}\.(mp3|m4a|wav|webm|ogg|mp4)$/', $rutaAnterior)) {
        $anteriorAbsoluta = $directorio . DIRECTORY_SEPARATOR . basename($rutaAnterior);
        if (is_file($anteriorAbsoluta)) {
            unlink($anteriorAbsoluta);
        }
    }

    responder(['ok' => true, 'idSolicitud' => (int) $idSolicitud, 'segmentos' => $segmentos]);
} catch (PDOException $e) {
    error_log('Error al preparar transcripcion de entrevista: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible verificar la solicitud para transcribir.'], 500);
} catch (Throwable $e) {
    $codigo = str_contains($e->getMessage(), 'GEMINI_API_KEY') ? 503 : 502;
    error_log('Error al procesar entrevista: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => $e->getMessage()], $codigo);
}
