<?php

declare(strict_types=1);

require_once __DIR__ . '/../../../config/conexion.php';
require_once __DIR__ . '/../../../helpers/google_oauth.php';

$frontendUrl = rtrim((string) (getenv('APP_FRONTEND_URL') ?: 'http://localhost:5173'), '/');
$idSolicitud = 1;
$destino = $frontendUrl . '/evaluador/evaluar/' . $idSolicitud;

try {
    $state = is_string($_GET['state'] ?? null) ? trim((string) $_GET['state']) : '';
    if (!preg_match('/^[a-f0-9]{64}$/', $state)) {
        throw new RuntimeException('Estado OAuth invalido.');
    }

    $pdo = obtenerConexion();
    $pdo->beginTransaction();

    $consulta = $pdo->prepare(
        'SELECT idEvaluador, idSolicitud, frontendUrl, expira, usadoEn,
                (expira >= NOW()) AS vigente
           FROM google_oauth_state
          WHERE state = :state
          FOR UPDATE'
    );
    $consulta->execute([':state' => $state]);
    $fila = $consulta->fetch();

    if (!$fila) {
        throw new RuntimeException('Estado OAuth inexistente.');
    }

    $idEvaluador = (int) $fila['idEvaluador'];
    $idSolicitud = max(1, (int) $fila['idSolicitud']);
    $frontendUrl = rtrim((string) $fila['frontendUrl'], '/');
    $destino = $frontendUrl . '/evaluador/evaluar/' . $idSolicitud;

    if (
        $fila['usadoEn'] !== null
        || (int) $fila['vigente'] !== 1
    ) {
        throw new RuntimeException('La autorizacion de Google expiro o ya fue utilizada.');
    }

    if (isset($_GET['error'])) {
        throw new RuntimeException('La autorizacion de Gmail fue cancelada.');
    }

    if (!is_string($_GET['code'] ?? null) || trim((string) $_GET['code']) === '') {
        throw new RuntimeException('Google no devolvio un codigo de autorizacion.');
    }

    $config = googleOAuthConfig();
    $tokens = googleOAuthRequest('https://oauth2.googleapis.com/token', 'POST', [
        'code' => (string) $_GET['code'],
        'client_id' => $config['clientId'],
        'client_secret' => $config['clientSecret'],
        'redirect_uri' => $config['redirectUri'],
        'grant_type' => 'authorization_code',
    ]);
    $accessToken = $tokens['access_token'] ?? null;
    if (!is_string($accessToken) || $accessToken === '') {
        throw new RuntimeException('Google no entrego un token de acceso valido.');
    }

    $perfil = googleOAuthRequest(
        'https://openidconnect.googleapis.com/v1/userinfo',
        'GET',
        null,
        ['Authorization: Bearer ' . $accessToken]
    );
    $correoGoogle = strtolower(trim((string) ($perfil['email'] ?? '')));
    if (!filter_var($correoGoogle, FILTER_VALIDATE_EMAIL) || ($perfil['email_verified'] ?? false) !== true) {
        throw new RuntimeException('Google no confirmo la direccion de correo autorizada.');
    }

    $refreshToken = $tokens['refresh_token'] ?? null;
    if (!is_string($refreshToken) || $refreshToken === '') {
        $previo = $pdo->prepare(
            'SELECT refreshTokenCifrado
               FROM evaluador_google_oauth
              WHERE idUsuario = :idUsuario
              LIMIT 1'
        );
        $previo->execute([':idUsuario' => $idEvaluador]);
        $tokenCifrado = $previo->fetchColumn();
        if (!is_string($tokenCifrado) || $tokenCifrado === '') {
            throw new RuntimeException('Google no entrego autorizacion persistente. Revoca el acceso anterior y vuelve a conectar.');
        }
    } else {
        $tokenCifrado = cifrarTokenGoogle($refreshToken, $config['encryptionKey']);
    }

    $guardar = $pdo->prepare(
        'INSERT INTO evaluador_google_oauth (idUsuario, correoGoogle, refreshTokenCifrado)
         VALUES (:idUsuario, :correo, :token)
         ON DUPLICATE KEY UPDATE correoGoogle = VALUES(correoGoogle),
                                 refreshTokenCifrado = VALUES(refreshTokenCifrado)'
    );
    $guardar->execute([
        ':idUsuario' => $idEvaluador,
        ':correo' => $correoGoogle,
        ':token' => $tokenCifrado,
    ]);

    $pdo->prepare('UPDATE google_oauth_state SET usadoEn = NOW() WHERE state = :state')
        ->execute([':state' => $state]);

    $pdo->commit();

    header('Location: ' . $destino . '?google=conectado', true, 303);
    exit;
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Error en callback OAuth de Gmail: ' . $e->getMessage());
    header('Location: ' . $destino . '?google=error', true, 303);
    exit;
}
