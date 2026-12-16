<?php

declare(strict_types=1);

require_once __DIR__ . '/../../../config/conexion.php';
require_once __DIR__ . '/../../../helpers/autorizacion.php';
require_once __DIR__ . '/../../../helpers/google_oauth.php';
require_once __DIR__ . '/../../../helpers/meet_reservas.php';

requerirPost();
$sesion = requerirRoles(['evaluador']);
$idEvaluador = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);
$fecha = trim((string) ($_POST['fecha'] ?? ''));
$hora = trim((string) ($_POST['hora'] ?? ''));

if ($idEvaluador < 1 || $idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}

$horario = validarFechaHoraMeet($fecha, $hora);
if (!$horario) {
    responder(['ok' => false, 'mensaje' => 'Ingresa una fecha y hora validas.'], 400);
}
if ($horario['inicio'] <= new DateTimeImmutable('now', new DateTimeZone('America/Santiago'))) {
    responder(['ok' => false, 'mensaje' => 'La entrevista debe agendarse en una fecha y hora futura.'], 400);
}

try {
    $pdo = obtenerConexion();
    $fila = obtenerSolicitudMeet($pdo, (int) $idSolicitud, $idEvaluador);
    if (!$fila) {
        responder(['ok' => false, 'mensaje' => 'La solicitud no existe o no esta asignada a tu usuario.'], 404);
    }
    if (!in_array($fila['estadoSolicitudEvaluacion'], ['pendiente', 'en_proceso', 'devuelta_evaluador'], true)) {
        responder(['ok' => false, 'mensaje' => 'La solicitud ya fue enviada a revision y no admite reservas.'], 409);
    }
    if (!$fila['correoPostulante'] || !filter_var($fila['correoPostulante'], FILTER_VALIDATE_EMAIL)) {
        responder(['ok' => false, 'mensaje' => 'El postulante no tiene un correo valido.'], 409);
    }

    $config = googleOAuthConfig();
    $candidato = trim($fila['nombres'] . ' ' . $fila['apellidoPaterno'] . ' ' . $fila['apellidoMaterno']);
    $datosEvento = [
        'fecha' => $horario['fecha'],
        'hora' => $horario['hora'],
        'candidato' => $candidato,
        'correoPostulante' => $fila['correoPostulante'],
        'correoEvaluador' => $fila['correoEvaluador'],
        'descripcion' => 'Entrevista psicologica laboral de AquaSeleccion.',
    ];

    $evento = $fila['idEventoGoogle']
        ? actualizarEventoMeetGoogle($pdo, $idEvaluador, $fila['idEventoGoogle'], $datosEvento, $config)
        : crearEventoMeetGoogle($pdo, $idEvaluador, $datosEvento, $config);

    $urlMeet = $evento['urlMeet'] !== '' ? $evento['urlMeet'] : (string) ($fila['urlMeet'] ?? '');
    if ($urlMeet === '' || $evento['idEvento'] === '') {
        throw new RuntimeException('Google no devolvio un enlace de Meet valido.');
    }

    $pdo->beginTransaction();
    $guardar = $pdo->prepare(
        "UPDATE solicitudevaluacion
            SET idEventoGoogle = :idEvento,
                urlMeet = :urlMeet,
                fechaEntrevista = :fecha,
                horaEntrevista = :hora,
                estadoReserva = 'reservada',
                reservaActualizadaEn = NOW()
          WHERE idSolicitudEvaluacion = :idSolicitud
            AND idUsuario = :idEvaluador"
    );
    $guardar->execute([
        ':idEvento' => $evento['idEvento'],
        ':urlMeet' => $urlMeet,
        ':fecha' => $horario['fecha'],
        ':hora' => $horario['hora'],
        ':idSolicitud' => (int) $idSolicitud,
        ':idEvaluador' => $idEvaluador,
    ]);
    $pdo->commit();

    $correoEnviado = true;
    try {
        enviarInvitacionGoogle($pdo, $idEvaluador, $fila['correoPostulante'], $urlMeet, $config, $datosEvento);
    } catch (Throwable $errorCorreo) {
        $correoEnviado = false;
        error_log('Reserva Meet creada, pero fallo el correo: ' . $errorCorreo->getMessage());
    }

    responder([
        'ok' => true,
        'mensaje' => $correoEnviado
            ? 'Reunion creada en Google Calendar y enlace enviado al postulante.'
            : 'Reunion creada en Google Calendar, pero el correo de invitacion no pudo enviarse.',
        'correoEnviado' => $correoEnviado,
        'reserva' => [
            'idEventoGoogle' => $evento['idEvento'],
            'urlMeet' => $urlMeet,
            'fechaEntrevista' => $horario['fecha'],
            'horaEntrevista' => $horario['hora'],
            'estadoReserva' => 'reservada',
        ],
    ]);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Error al guardar reserva Meet: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible guardar la reserva.'], 500);
} catch (RuntimeException $e) {
    responder(['ok' => false, 'mensaje' => $e->getMessage()], 503);
}
