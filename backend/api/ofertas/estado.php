<?php

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/ofertas.php';

requerirPost();
requerirRoles(['analista', 'administrador']);

$id = filter_var($_POST['idOferta'] ?? null, FILTER_VALIDATE_INT);
$estado = trim((string) ($_POST['estado'] ?? ''));

if ($id === false || $id < 1 || !ofertaEstadoValido($estado)) {
    responder(['ok' => false, 'mensaje' => 'Oferta o estado no valido.'], 400);
}

try {
    $pdo = obtenerConexion();
    $oferta = ofertaPorId($pdo, (int) $id);
    if (!$oferta) {
        responder(['ok' => false, 'mensaje' => 'La oferta no existe.'], 404);
    }

    $fechaPublicacion = $oferta['fechaPublicacion'];
    if ($estado === 'publicada' && !$fechaPublicacion) {
        $fechaPublicacion = date('Y-m-d');
    }

    $consulta = $pdo->prepare(
        'UPDATE oferta SET estado = :estado, fechaPublicacion = :fechaPublicacion WHERE idOferta = :idOferta'
    );
    $consulta->execute([
        ':estado' => $estado,
        ':fechaPublicacion' => $fechaPublicacion,
        ':idOferta' => (int) $id,
    ]);

    responder([
        'ok' => true,
        'mensaje' => 'Estado de la oferta actualizado.',
        'oferta' => ofertaPorId($pdo, (int) $id),
    ]);
} catch (PDOException $e) {
    error_log('Error al cambiar estado de oferta: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible actualizar la oferta.'], 500);
}
