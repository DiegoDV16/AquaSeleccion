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
        throw new RuntimeException('Conecta primero tu cuenta profesional de Google.');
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
    string $correoEvaluador,
    string $correoPostulante,
    string $nombrePostulante,
    string $enlaceMeet,
    array $config
): void {
    $google = obtenerTokenGoogle($pdo, $idEvaluador, $config);
    if (strcasecmp($google['correo'], $correoEvaluador) !== 0) {
        throw new RuntimeException('La cuenta Google conectada no coincide con el correo profesional del Evaluador.');
    }

    $asunto = 'Invitacion a entrevista laboral - AquaSeleccion';
    $cuerpo = "Hola {$nombrePostulante},\r\n\r\n"
        . "Te invitamos a una entrevista para el proceso de seleccion.\r\n"
        . "Enlace de Google Meet: {$enlaceMeet}\r\n\r\n"
        . "Saludos,\r\n{$correoEvaluador}";
    $mensaje = 'To: ' . $correoPostulante . "\r\n"
        . 'From: ' . $correoEvaluador . "\r\n"
        . 'Reply-To: ' . $correoEvaluador . "\r\n"
        . 'Subject: =?UTF-8?B?' . base64_encode($asunto) . "?=\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($cuerpo));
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
