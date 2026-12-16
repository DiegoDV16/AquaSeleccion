<?php

declare(strict_types=1);

require_once __DIR__ . '/../../../config/conexion.php';
require_once __DIR__ . '/../../../helpers/autorizacion.php';
require_once __DIR__ . '/../../../helpers/google_oauth.php';

requerirPost();
$sesion = requerirRoles(['evaluador']);
$idEvaluador = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);
$enlaceMeet = trim((string) ($_POST['enlaceMeet'] ?? ''));
$partesUrl = parse_url($enlaceMeet);

if ($idEvaluador < 1 || $idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}
if (
    !is_array($partesUrl)
    || strtolower((string) ($partesUrl['scheme'] ?? '')) !== 'https'
    || strtolower((string) ($partesUrl['host'] ?? '')) !== 'meet.google.com'
    || !preg_match('#^/[a-zA-Z0-9-]{4,}(?:/)?$#', (string) ($partesUrl['path'] ?? ''))
    || isset($partesUrl['user'])
    || isset($partesUrl['pass'])
) {
    responder(['ok' => false, 'mensaje' => 'Ingresa un enlace valido de https://meet.google.com/.'], 400);
}

try {
    $pdo = obtenerConexion();
    $consulta = $pdo->prepare(
        'SELECT c.correo AS correoPostulante,
                c.nombres,
                c.apellidoPaterno,
                c.apellidoMaterno,
                s.estadoSolicitudEvaluacion,
                s.fechaEntrevista,
                s.horaEntrevista
           FROM solicitudevaluacion s
           INNER JOIN candidato c ON c.idCandidato = s.idCandidato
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
    if (!in_array($fila['estadoSolicitudEvaluacion'], ['pendiente', 'en_proceso', 'devuelta_evaluador'], true)) {
        responder(['ok' => false, 'mensaje' => 'La solicitud ya fue enviada a revision y no admite nuevas invitaciones.'], 409);
    }
    if (!filter_var($fila['correoPostulante'], FILTER_VALIDATE_EMAIL)) {
        responder(['ok' => false, 'mensaje' => 'El postulante no tiene un correo valido registrado.'], 409);
    }
    $config = googleOAuthConfig();
    enviarInvitacionGoogle(
        $pdo,
        $idEvaluador,
        (string) $fila['correoPostulante'],
        $enlaceMeet,
        $config,
        [
            'candidato' => trim(implode(' ', array_filter([
                (string) ($fila['nombres'] ?? ''),
                (string) ($fila['apellidoPaterno'] ?? ''),
                (string) ($fila['apellidoMaterno'] ?? ''),
            ]))),
            'fecha' => (string) ($fila['fechaEntrevista'] ?? ''),
            'hora' => (string) ($fila['horaEntrevista'] ?? ''),
        ]
    );

    responder(['ok' => true, 'mensaje' => 'La invitacion fue enviada desde la cuenta de Google conectada.']);
} catch (PDOException $e) {
    error_log('Error al preparar invitacion Meet: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible preparar la invitacion.'], 500);
} catch (RuntimeException $e) {
    responder(['ok' => false, 'mensaje' => $e->getMessage()], 503);
}
