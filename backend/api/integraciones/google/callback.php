<?php

declare(strict_types=1);

require_once __DIR__ . '/../../../config/conexion.php';
require_once __DIR__ . '/../../../config/sesion.php';
require_once __DIR__ . '/../../../helpers/google_oauth.php';

$sesion = usuarioAutenticado();
$oauthState = $_SESSION['google_oauth_state'] ?? null;
unset($_SESSION['google_oauth_state']);

$frontendUrl = rtrim((string) (getenv('APP_FRONTEND_URL') ?: 'http://localhost:5173'), '/');
$idSolicitud = is_array($oauthState) ? (int) ($oauthState['idSolicitud'] ?? 0) : 0;
$destino = $frontendUrl . '/evaluador/evaluar/' . max(1, $idSolicitud);

try {
    if (
        !is_array($oauthState)
        || !is_array($sesion)
        || ($sesion['rol_id'] ?? '') !== 'evaluador'
        || (int) ($sesion['id'] ?? 0) !== (int) ($oauthState['idEvaluador'] ?? 0)
        || !is_string($_GET['state'] ?? null)
        || !hash_equals((string) $oauthState['state'], (string) $_GET['state'])
        || (int) ($oauthState['expira'] ?? 0) < time()
        || !is_string($_GET['code'] ?? null)
    ) {
        throw new RuntimeException('La autorizacion de Google expiro o no corresponde a esta sesion.');
    }

    if (isset($_GET['error'])) {
        throw new RuntimeException('La autorizacion de Gmail fue cancelada.');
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

    $pdo = obtenerConexion();
    $usuario = $pdo->prepare('SELECT correo FROM usuario WHERE idUsuario = :idUsuario LIMIT 1');
    $usuario->execute([':idUsuario' => (int) $sesion['id']]);
    $correoProfesional = strtolower(trim((string) $usuario->fetchColumn()));
    if ($correoProfesional === '' || !hash_equals($correoProfesional, $correoGoogle)) {
        throw new RuntimeException('Conecta la cuenta Google que coincide con tu correo profesional del sistema.');
    }

    $refreshToken = $tokens['refresh_token'] ?? null;
    if (!is_string($refreshToken) || $refreshToken === '') {
        $previo = $pdo->prepare(
            'SELECT refreshTokenCifrado FROM evaluador_google_oauth WHERE idUsuario = :idUsuario LIMIT 1'
        );
        $previo->execute([':idUsuario' => (int) $sesion['id']]);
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
        ':idUsuario' => (int) $sesion['id'],
        ':correo' => $correoGoogle,
        ':token' => $tokenCifrado,
    ]);

    header('Location: ' . $destino . '?google=conectado', true, 303);
    exit;
} catch (PDOException $e) {
    error_log('Error al guardar autorizacion OAuth de Gmail: ' . $e->getMessage());
    header('Location: ' . $destino . '?google=error', true, 303);
    exit;
} catch (RuntimeException $e) {
    error_log('Error en callback OAuth de Gmail: ' . $e->getMessage());
    header('Location: ' . $destino . '?google=error', true, 303);
    exit;
}
