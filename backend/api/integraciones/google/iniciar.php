<?php

declare(strict_types=1);

require_once __DIR__ . '/../../../helpers/autorizacion.php';
require_once __DIR__ . '/../../../helpers/google_oauth.php';
require_once __DIR__ . '/../../../config/conexion.php';

requerirPost();
$sesion = requerirRoles(['evaluador']);
$idEvaluador = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);

if ($idEvaluador < 1 || $idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'No se pudo identificar la solicitud para conectar Google.'], 400);
}

try {
    $config = googleOAuthConfig();
    $pdo = obtenerConexion();
    $asignada = $pdo->prepare(
        "SELECT estadoSolicitudEvaluacion
           FROM solicitudevaluacion
          WHERE idSolicitudEvaluacion = :idSolicitud AND idUsuario = :idEvaluador
          LIMIT 1"
    );
    $asignada->execute([
        ':idSolicitud' => $idSolicitud,
        ':idEvaluador' => $idEvaluador,
    ]);
    $estadoSolicitud = $asignada->fetchColumn();
    if (!$estadoSolicitud) {
        responder(['ok' => false, 'mensaje' => 'La solicitud no existe o no esta asignada a tu usuario.'], 404);
    }
    if (!in_array($estadoSolicitud, ['pendiente', 'en_proceso', 'devuelta_evaluador'], true)) {
        responder(['ok' => false, 'mensaje' => 'La solicitud ya fue enviada a revision y no admite nuevas invitaciones.'], 409);
    }

    $state = bin2hex(random_bytes(32));
    $frontendUrl = (string) ($config['frontendUrl'] ?? 'http://localhost:5173');

    $pdo->prepare('DELETE FROM google_oauth_state WHERE expira < NOW()')->execute();
    $guardarEstado = $pdo->prepare(
        'INSERT INTO google_oauth_state
            (state, idEvaluador, idSolicitud, frontendUrl, expira)
         VALUES
            (:state, :idEvaluador, :idSolicitud, :frontendUrl, DATE_ADD(NOW(), INTERVAL 10 MINUTE))'
    );
    $guardarEstado->execute([
        ':state' => $state,
        ':idEvaluador' => $idEvaluador,
        ':idSolicitud' => (int) $idSolicitud,
        ':frontendUrl' => $frontendUrl,
    ]);
    $parametros = [
        'client_id' => $config['clientId'],
        'redirect_uri' => $config['redirectUri'],
        'response_type' => 'code',
        'scope' => 'openid email https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/calendar.events',
        'access_type' => 'offline',
        'prompt' => 'consent',
        'include_granted_scopes' => 'true',
        'state' => $state,
    ];

    responder([
        'ok' => true,
        'url' => 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query($parametros, '', '&', PHP_QUERY_RFC3986),
    ]);
} catch (RuntimeException $e) {
    responder(['ok' => false, 'mensaje' => $e->getMessage()], 503);
}
