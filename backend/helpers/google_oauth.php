<?php

declare(strict_types=1);

function googleOAuthConfig(): array
{
    $config = [
        'clientId' => trim((string) getenv('GOOGLE_OAUTH_CLIENT_ID')),
        'clientSecret' => trim((string) getenv('GOOGLE_OAUTH_CLIENT_SECRET')),
        'redirectUri' => trim((string) getenv('GOOGLE_OAUTH_REDIRECT_URI')),
        'frontendUrl' => rtrim(trim((string) (getenv('APP_FRONTEND_URL') ?: 'http://localhost:5173')), '/'),
        'encryptionKey' => trim((string) getenv('GOOGLE_TOKEN_ENCRYPTION_KEY')),
    ];

    $local = __DIR__ . '/../config/google_oauth.local.php';
    if (is_file($local)) {
        $localConfig = require $local;
        if (is_array($localConfig)) {
            foreach ($config as $key => $value) {
                if (isset($localConfig[$key]) && is_string($localConfig[$key])) {
                    $config[$key] = trim($localConfig[$key]);
                }
            }
        }
    }

    foreach (['clientId', 'clientSecret', 'redirectUri', 'encryptionKey'] as $required) {
        if ($config[$required] === '') {
            throw new RuntimeException('Falta configurar OAuth de Google en el servidor.');
        }
    }

    $key = base64_decode($config['encryptionKey'], true);
    if ($key === false || strlen($key) !== 32) {
        throw new RuntimeException('GOOGLE_TOKEN_ENCRYPTION_KEY debe ser una clave Base64 de 32 bytes.');
    }
    $config['encryptionKey'] = $key;

    return $config;
}

/**
 * Llama a un endpoint JSON de Google y valida el codigo HTTP y la respuesta.
 *
 * @param array<string, string> $headers
 * @return array<string, mixed>
 */
function googleOAuthRequest(string $url, string $method, ?array $payload = null, array $headers = []): array
{
    $curl = curl_init($url);
    if ($curl === false) {
        throw new RuntimeException('No se pudo iniciar la conexion con Google.');
    }

    $encabezados = ['Accept: application/json'];
    $tipoContenido = '';
    foreach ($headers as $header) {
        if (stripos($header, 'Content-Type:') === 0) {
            $tipoContenido = trim(substr($header, strlen('Content-Type:')));
            break;
        }
    }
    if ($payload !== null) {
        $tipoContenido = $tipoContenido !== '' ? $tipoContenido : 'application/x-www-form-urlencoded';
        $encabezados[] = 'Content-Type: ' . $tipoContenido;
    }
    foreach ($headers as $header) {
        if ($payload !== null && stripos($header, 'Content-Type:') === 0) {
            continue;
        }
        $encabezados[] = $header;
    }
    $opciones = [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $encabezados,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 15,
        CURLOPT_TIMEOUT => 45,
    ];
    if ($payload !== null) {
        $opciones[CURLOPT_POSTFIELDS] = $tipoContenido === 'application/json'
            ? json_encode($payload, JSON_UNESCAPED_UNICODE)
            : http_build_query($payload, '', '&', PHP_QUERY_RFC3986);
    }
    curl_setopt_array($curl, $opciones);
    $respuesta = curl_exec($curl);
    $codigo = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    $error = curl_errno($curl);
    curl_close($curl);

    if ($respuesta === false || $error !== 0) {
        throw new RuntimeException('No se pudo contactar con Google. Intentalo nuevamente.');
    }
    $datos = json_decode($respuesta, true);
    if ($codigo < 200 || $codigo >= 300 || !is_array($datos)) {
        error_log('Google OAuth respondio HTTP ' . $codigo . '.');
        throw new RuntimeException('Google no autorizo la operacion. Revisa la cuenta y la configuracion OAuth.');
    }

    return $datos;
}

function cifrarTokenGoogle(string $token, string $clave): string
{
    $iv = random_bytes(12);
    $tag = '';
    $cifrado = openssl_encrypt($token, 'aes-256-gcm', $clave, OPENSSL_RAW_DATA, $iv, $tag);
    if ($cifrado === false) {
        throw new RuntimeException('No se pudo proteger el token de Google.');
    }

    return base64_encode($iv . $tag . $cifrado);
}

function descifrarTokenGoogle(string $tokenCifrado, string $clave): string
{
    $binario = base64_decode($tokenCifrado, true);
    if ($binario === false || strlen($binario) < 29) {
        throw new RuntimeException('La autorizacion de Google almacenada no es valida.');
    }
    $token = openssl_decrypt(
        substr($binario, 28),
        'aes-256-gcm',
        $clave,
        OPENSSL_RAW_DATA,
        substr($binario, 0, 12),
        substr($binario, 12, 16)
    );
    if ($token === false) {
        throw new RuntimeException('No se pudo leer la autorizacion almacenada de Google.');
    }

    return $token;
}

/**
 * Recupera un token de acceso fresco para el Evaluador.
 *
 * @return array{token: string, correo: string}
 */
function obtenerTokenGoogle(PDO $pdo, int $idEvaluador, array $config): array
{
    $consulta = $pdo->prepare(
        'SELECT correoGoogle, refreshTokenCifrado
           FROM evaluador_google_oauth
          WHERE idUsuario = :idUsuario
          LIMIT 1'
    );
    $consulta->execute([':idUsuario' => $idEvaluador]);
    $fila = $consulta->fetch();
    if (!$fila) {
        throw new RuntimeException('Conecta primero la cuenta Google desde la que enviaras la invitacion.');
    }

    $refreshToken = descifrarTokenGoogle((string) $fila['refreshTokenCifrado'], $config['encryptionKey']);
    $respuesta = googleOAuthRequest('https://oauth2.googleapis.com/token', 'POST', [
        'client_id' => $config['clientId'],
        'client_secret' => $config['clientSecret'],
        'refresh_token' => $refreshToken,
        'grant_type' => 'refresh_token',
    ]);
    $accessToken = $respuesta['access_token'] ?? null;
    if (!is_string($accessToken) || $accessToken === '') {
        throw new RuntimeException('Google no entrego un token de acceso valido.');
    }

    return ['token' => $accessToken, 'correo' => (string) $fila['correoGoogle']];
}

/**
 * Envía una invitacion por Gmail con la cuenta Google vinculada al Evaluador.
 */
function enviarInvitacionGoogle(
    PDO $pdo,
    int $idEvaluador,
    string $correoPostulante,
    string $enlaceMeet,
    array $config,
    array $datos = []
): void {
    $google = obtenerTokenGoogle($pdo, $idEvaluador, $config);

    $fechaTexto = '';
    $horaTexto = '';
    if (!empty($datos['fecha'])) {
        $fechaObjeto = DateTimeImmutable::createFromFormat('!Y-m-d', (string) $datos['fecha']);
        $fechaTexto = $fechaObjeto instanceof DateTimeImmutable
            ? $fechaObjeto->format('d/m/Y')
            : (string) $datos['fecha'];
    }
    if (!empty($datos['hora'])) {
        $horaTexto = substr((string) $datos['hora'], 0, 5);
    }

    $plantilla = __DIR__ . '/../templates/emails/invitacion_meet.php';
    if (is_file($plantilla)) {
        ob_start();
        include $plantilla;
        $html = (string) ob_get_clean();
    } else {
        $html = '<p>Has sido invitado a una entrevista psicolaboral.</p><p><a href="'
            . htmlspecialchars($enlaceMeet, ENT_QUOTES, 'UTF-8') . '">Ingresar a Google Meet</a></p>';
    }

    $nombre = trim((string) ($datos['candidato'] ?? ''));
    $texto = ($nombre !== '' ? 'Hola, ' . $nombre . ".\n\n" : "Hola.\n\n")
        . "Te invito a una entrevista psicolaboral en AquaChile.\n";
    if ($fechaTexto !== '' || $horaTexto !== '') {
        $texto .= 'Fecha y hora: ' . trim($fechaTexto . ' ' . $horaTexto) . " (hora de Chile).\n";
    }
    $texto .= "Conéctate entre 5 y 10 minutos antes y revisa tu micrófono y cámara.\n\n"
        . $enlaceMeet . "\n";

    $asunto = 'Citación a entrevista psicolaboral - AquaSeleccion';
    $boundary = 'aqua-' . bin2hex(random_bytes(12));
    $mensaje = 'To: ' . $correoPostulante . "\r\n"
        . 'From: ' . $google['correo'] . "\r\n"
        . 'Reply-To: ' . $google['correo'] . "\r\n"
        . 'Subject: =?UTF-8?B?' . base64_encode($asunto) . "?=\r\n"
        . "MIME-Version: 1.0\r\n"
        . 'Content-Type: multipart/alternative; boundary="' . $boundary . "\"\r\n\r\n"
        . '--' . $boundary . "\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($texto))
        . '--' . $boundary . "\r\n"
        . "Content-Type: text/html; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($html))
        . '--' . $boundary . "--\r\n";

    $raw = rtrim(strtr(base64_encode($mensaje), '+/', '-_'), '=');
    googleOAuthRequest(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
        'POST',
        ['raw' => $raw],
        [
            'Authorization: Bearer ' . $google['token'],
            'Content-Type: application/json',
        ]
    );
}

function crearEventoMeetGoogle(PDO $pdo, int $idEvaluador, array $datos, array $config): array
{
    $google = obtenerTokenGoogle($pdo, $idEvaluador, $config);
    $inicio = new DateTimeImmutable(
        $datos['fecha'] . ' ' . $datos['hora'],
        new DateTimeZone('America/Santiago')
    );
    $fin = $inicio->modify('+60 minutes');

    $asistentes = [];
    foreach (array_unique(array_filter([
        trim((string) ($datos['correoPostulante'] ?? '')),
        trim((string) ($datos['correoEvaluador'] ?? '')),
    ])) as $correo) {
        if (filter_var($correo, FILTER_VALIDATE_EMAIL)) {
            $asistentes[] = ['email' => $correo];
        }
    }

    $evento = [
        'summary' => 'Evaluacion psicolaboral - ' . (string) ($datos['candidato'] ?? 'Postulante'),
        'description' => (string) ($datos['descripcion'] ?? 'Entrevista psicologica laboral.'),
        'start' => ['dateTime' => $inicio->format('c'), 'timeZone' => 'America/Santiago'],
        'end' => ['dateTime' => $fin->format('c'), 'timeZone' => 'America/Santiago'],
        'attendees' => $asistentes,
        'conferenceData' => [
            'createRequest' => [
                'requestId' => 'aqua-' . bin2hex(random_bytes(12)),
                'conferenceSolutionKey' => ['type' => 'hangoutsMeet'],
            ],
        ],
    ];

    $respuesta = googleOAuthRequest(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all',
        'POST',
        $evento,
        [
            'Authorization: Bearer ' . $google['token'],
            'Content-Type: application/json',
        ]
    );

    return normalizarEventoGoogle($respuesta, $inicio->format('Y-m-d'), $inicio->format('H:i'));
}

function actualizarEventoMeetGoogle(
    PDO $pdo,
    int $idEvaluador,
    string $idEvento,
    array $datos,
    array $config
): array {
    $google = obtenerTokenGoogle($pdo, $idEvaluador, $config);
    $inicio = new DateTimeImmutable(
        $datos['fecha'] . ' ' . $datos['hora'],
        new DateTimeZone('America/Santiago')
    );
    $fin = $inicio->modify('+60 minutes');

    $asistentes = [];
    foreach (array_unique(array_filter([
        trim((string) ($datos['correoPostulante'] ?? '')),
        trim((string) ($datos['correoEvaluador'] ?? '')),
    ])) as $correo) {
        if (filter_var($correo, FILTER_VALIDATE_EMAIL)) {
            $asistentes[] = ['email' => $correo];
        }
    }

    $evento = [
        'summary' => 'Evaluacion psicolaboral - ' . (string) ($datos['candidato'] ?? 'Postulante'),
        'description' => (string) ($datos['descripcion'] ?? 'Entrevista psicologica laboral.'),
        'start' => ['dateTime' => $inicio->format('c'), 'timeZone' => 'America/Santiago'],
        'end' => ['dateTime' => $fin->format('c'), 'timeZone' => 'America/Santiago'],
        'attendees' => $asistentes,
    ];

    $respuesta = googleOAuthRequest(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events/'
            . rawurlencode($idEvento) . '?conferenceDataVersion=1&sendUpdates=all',
        'PATCH',
        $evento,
        [
            'Authorization: Bearer ' . $google['token'],
            'Content-Type: application/json',
        ]
    );

    return normalizarEventoGoogle($respuesta, $inicio->format('Y-m-d'), $inicio->format('H:i'));
}

function normalizarEventoGoogle(array $evento, string $fecha, string $hora): array
{
    $urlMeet = (string) ($evento['hangoutLink'] ?? '');

    if ($urlMeet === '' && isset($evento['conferenceData']['entryPoints'])) {
        foreach ($evento['conferenceData']['entryPoints'] as $punto) {
            if (($punto['entryPointType'] ?? '') === 'video' && !empty($punto['uri'])) {
                $urlMeet = (string) $punto['uri'];
                break;
            }
        }
    }

    return [
        'idEvento' => (string) ($evento['id'] ?? ''),
        'urlMeet' => $urlMeet,
        'htmlLink' => (string) ($evento['htmlLink'] ?? ''),
        'fecha' => $fecha,
        'hora' => $hora,
    ];
}
