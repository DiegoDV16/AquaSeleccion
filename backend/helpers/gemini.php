<?php

/**
 * gemini.php
 * Llamadas estructuradas a Gemini desde el servidor. No registra contenido
 * de CV, transcripciones ni credenciales.
 */

declare(strict_types=1);

require_once __DIR__ . '/respuesta.php';

/**
 * Comprueba que la solicitud siga asignada al evaluador y abierta.
 *
 * @return array{idCandidato: int, cargo: string, estado: string}
 */
function obtenerSolicitudParaGemini(PDO $pdo, int $idEvaluador, int $idSolicitud): array
{
    $consulta = $pdo->prepare(
        'SELECT s.idCandidato,
                s.estadoSolicitudEvaluacion AS estado,
                ca.cargo
           FROM solicitudevaluacion s
           INNER JOIN candidato c ON c.idCandidato = s.idCandidato
           INNER JOIN cargo ca ON ca.idCargo = c.idCargo
          WHERE s.idSolicitudEvaluacion = :idSolicitud
            AND s.idUsuario = :idEvaluador
          LIMIT 1'
    );
    $consulta->execute([
        ':idSolicitud' => $idSolicitud,
        ':idEvaluador' => $idEvaluador,
    ]);
    $fila = $consulta->fetch();

    if (!$fila) {
        responder(['ok' => false, 'mensaje' => 'La solicitud no existe o no esta asignada a tu usuario.'], 404);
    }

    if (!in_array($fila['estado'], ['pendiente', 'en_proceso', 'devuelta_evaluador'], true)) {
        responder(['ok' => false, 'mensaje' => 'La solicitud ya fue enviada a revision y no admite cambios del Evaluador.'], 409);
    }

    return [
        'idCandidato' => (int) $fila['idCandidato'],
        'cargo' => (string) $fila['cargo'],
        'estado' => (string) $fila['estado'],
    ];
}

/**
 * Obtiene los datos laborales de una solicitud disponible para analisis del
 * Analista, sin confiar en el contenido enviado por el cliente.
 *
 * @return array{idCandidato: int, cargo: string, estado: string}
 */
function obtenerSolicitudParaAnalista(PDO $pdo, int $idSolicitud): array
{
    $consulta = $pdo->prepare(
        'SELECT s.idCandidato,
                s.estadoSolicitudEvaluacion AS estado,
                ca.cargo
           FROM solicitudevaluacion s
           INNER JOIN candidato c ON c.idCandidato = s.idCandidato
           INNER JOIN cargo ca ON ca.idCargo = c.idCargo
          WHERE s.idSolicitudEvaluacion = :idSolicitud
          LIMIT 1'
    );
    $consulta->execute([':idSolicitud' => $idSolicitud]);
    $fila = $consulta->fetch();

    if (!$fila) {
        responder(['ok' => false, 'mensaje' => 'La solicitud indicada no existe.'], 404);
    }

    if (!in_array($fila['estado'], ['pendiente_analista', 'pendiente_jefatura'], true)) {
        responder(['ok' => false, 'mensaje' => 'La solicitud no esta disponible para analisis del Analista.'], 409);
    }

    return [
        'idCandidato' => (int) $fila['idCandidato'],
        'cargo' => (string) $fila['cargo'],
        'estado' => (string) $fila['estado'],
    ];
}

/**
 * Carga archivos grandes mediante Files API sin convertirlos a base64 en
 * memoria. Los URI se eliminan al finalizar su uso.
 *
 * @return array{name: string, uri: string}
 */
function subirArchivoGemini(string $ruta, string $mime, string $nombre): array
{
    $apiKey = trim((string) getenv('GEMINI_API_KEY'));
    $tamano = filesize($ruta);
    if ($apiKey === '' || $tamano === false || $tamano < 1) {
        throw new RuntimeException($apiKey === ''
            ? 'Falta configurar GEMINI_API_KEY en el servidor.'
            : 'No se pudo leer la grabacion para enviarla a Gemini.');
    }

    $encabezadosRespuesta = [];
    $inicio = curl_init('https://generativelanguage.googleapis.com/upload/v1beta/files');
    if ($inicio === false) {
        throw new RuntimeException('No se pudo iniciar la carga segura a Gemini.');
    }

    curl_setopt_array($inicio, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode(
            ['file' => ['display_name' => mb_substr($nombre, 0, 100, 'UTF-8')]],
            JSON_UNESCAPED_UNICODE
        ),
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'x-goog-api-key: ' . $apiKey,
            'X-Goog-Upload-Protocol: resumable',
            'X-Goog-Upload-Command: start',
            'X-Goog-Upload-Header-Content-Length: ' . $tamano,
            'X-Goog-Upload-Header-Content-Type: ' . $mime,
        ],
        CURLOPT_HEADERFUNCTION => static function ($curl, string $line) use (&$encabezadosRespuesta): int {
            $partes = explode(':', $line, 2);
            if (count($partes) === 2) {
                $encabezadosRespuesta[strtolower(trim($partes[0]))] = trim($partes[1]);
            }

            return strlen($line);
        },
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 20,
        CURLOPT_TIMEOUT => 60,
    ]);

    $respuestaInicio = curl_exec($inicio);
    $codigoInicio = (int) curl_getinfo($inicio, CURLINFO_HTTP_CODE);
    $errorInicio = curl_errno($inicio);
    curl_close($inicio);

    $urlCarga = $encabezadosRespuesta['x-goog-upload-url'] ?? '';
    if ($respuestaInicio === false || $errorInicio !== 0 || $codigoInicio < 200 || $codigoInicio >= 300 || $urlCarga === '') {
        throw new RuntimeException('Gemini no pudo iniciar la carga de la grabacion (HTTP ' . $codigoInicio . ').');
    }

    $archivo = fopen($ruta, 'rb');
    if ($archivo === false) {
        throw new RuntimeException('No se pudo abrir la grabacion para enviarla a Gemini.');
    }

    $carga = curl_init($urlCarga);
    if ($carga === false) {
        fclose($archivo);
        throw new RuntimeException('No se pudo preparar la carga de la grabacion a Gemini.');
    }

    curl_setopt_array($carga, [
        CURLOPT_UPLOAD => true,
        CURLOPT_CUSTOMREQUEST => 'POST',
        CURLOPT_INFILE => $archivo,
        CURLOPT_INFILESIZE => $tamano,
        CURLOPT_HTTPHEADER => [
            'Content-Length: ' . $tamano,
            'X-Goog-Upload-Offset: 0',
            'X-Goog-Upload-Command: upload, finalize',
            'Content-Type: ' . $mime,
        ],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 20,
        CURLOPT_TIMEOUT => 900,
    ]);

    $respuestaCarga = curl_exec($carga);
    $codigoCarga = (int) curl_getinfo($carga, CURLINFO_HTTP_CODE);
    $errorCarga = curl_errno($carga);
    curl_close($carga);
    fclose($archivo);

    if ($respuestaCarga === false || $errorCarga !== 0 || $codigoCarga < 200 || $codigoCarga >= 300) {
        throw new RuntimeException('Gemini no pudo recibir la grabacion (HTTP ' . $codigoCarga . ').');
    }

    $datos = json_decode($respuestaCarga, true);
    $nombreArchivo = $datos['file']['name'] ?? null;
    $uri = $datos['file']['uri'] ?? null;
    if (!is_string($nombreArchivo) || !is_string($uri) || $nombreArchivo === '' || $uri === '') {
        throw new RuntimeException('Gemini devolvio datos de archivo incompletos.');
    }

    return ['name' => $nombreArchivo, 'uri' => $uri];
}

function eliminarArchivoGemini(string $nombre): void
{
    $apiKey = trim((string) getenv('GEMINI_API_KEY'));
    if ($apiKey === '' || !preg_match('#^files/[a-zA-Z0-9_-]+$#', $nombre)) {
        return;
    }

    $curl = curl_init('https://generativelanguage.googleapis.com/v1beta/' . $nombre);
    if ($curl === false) {
        error_log('No se pudo iniciar la eliminacion del archivo temporal de Gemini.');
        return;
    }

    curl_setopt_array($curl, [
        CURLOPT_CUSTOMREQUEST => 'DELETE',
        CURLOPT_HTTPHEADER => ['x-goog-api-key: ' . $apiKey],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 30,
    ]);
    $respuesta = curl_exec($curl);
    $codigo = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    $error = curl_errno($curl);
    curl_close($curl);

    if ($respuesta === false || $error !== 0 || ($codigo !== 200 && $codigo !== 204)) {
        error_log('Gemini no confirmo la eliminacion del archivo temporal (HTTP ' . $codigo . ').');
    }
}

/**
 * Solicita una respuesta JSON validada por esquema a Gemini.
 *
 * @param array<int, array<string, mixed>> $partes
 * @param array<string, mixed> $esquema
 * @return array<string, mixed>
 */
function generarJsonGemini(array $partes, array $esquema): array
{
    $apiKey = trim((string) getenv('GEMINI_API_KEY'));

    if ($apiKey === '') {
        throw new RuntimeException('Falta configurar GEMINI_API_KEY en el servidor.');
    }

    $modelo = trim((string) (getenv('GEMINI_MODEL') ?: 'gemini-3.5-flash-lite'));
    if (!preg_match('/^[a-zA-Z0-9._-]+$/', $modelo)) {
        throw new RuntimeException('La configuracion del modelo Gemini no es valida.');
    }

    $cuerpo = json_encode([
        'contents' => [['parts' => $partes]],
        'generationConfig' => [
            'responseMimeType' => 'application/json',
            'responseSchema' => $esquema,
            'temperature' => 0.1,
        ],
    ], JSON_UNESCAPED_UNICODE);

    if ($cuerpo === false) {
        throw new RuntimeException('No se pudo preparar la solicitud de Gemini.');
    }

    $curl = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . $modelo . ':generateContent');
    if ($curl === false) {
        throw new RuntimeException('No se pudo iniciar la solicitud de Gemini.');
    }

    curl_setopt_array($curl, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $cuerpo,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'x-goog-api-key: ' . $apiKey,
        ],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 15,
        CURLOPT_TIMEOUT => 180,
    ]);

    $respuesta = curl_exec($curl);
    $codigoHttp = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    $errorCurl = curl_errno($curl);
    curl_close($curl);

    if ($respuesta === false || $errorCurl !== 0) {
        throw new RuntimeException('No se pudo contactar con Gemini. Intentalo nuevamente.');
    }

    if ($codigoHttp < 200 || $codigoHttp >= 300) {
        throw new RuntimeException(
            'Gemini rechazo la solicitud (HTTP ' . $codigoHttp . '). Revisa la clave, el modelo y la cuota.'
        );
    }

    $datos = json_decode($respuesta, true);
    $texto = $datos['candidates'][0]['content']['parts'][0]['text'] ?? null;

    if (!is_string($texto)) {
        throw new RuntimeException('Gemini devolvio una respuesta inesperada.');
    }

    $resultado = json_decode($texto, true);
    if (!is_array($resultado)) {
        throw new RuntimeException('Gemini devolvio una respuesta que no cumple el formato esperado.');
    }

    return $resultado;
}
