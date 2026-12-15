<?php

declare(strict_types=1);

require_once __DIR__ . '/../../../config/conexion.php';
require_once __DIR__ . '/../../../helpers/autorizacion.php';
require_once __DIR__ . '/../../../helpers/meet_reservas.php';

requerirPost();
$sesion = requerirRoles(['evaluador']);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);

if ($idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}

try {
    $pdo = obtenerConexion();
    $fila = obtenerSolicitudMeet($pdo, (int) $idSolicitud, (int) ($sesion['id'] ?? 0));
    if (!$fila) {
        responder(['ok' => false, 'mensaje' => 'La solicitud no existe o no esta asignada a tu usuario.'], 404);
    }

    responder([
        'ok' => true,
        'reserva' => reservaMeetRespuesta($fila),
    ]);
} catch (PDOException $e) {
    error_log('Error al consultar reserva Meet: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible consultar la reserva.'], 500);
}
