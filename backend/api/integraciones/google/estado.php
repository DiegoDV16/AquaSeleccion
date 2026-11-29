<?php

declare(strict_types=1);

require_once __DIR__ . '/../../../helpers/autorizacion.php';
require_once __DIR__ . '/../../../config/conexion.php';

requerirPost();
$sesion = requerirRoles(['evaluador']);
$idEvaluador = (int) ($sesion['id'] ?? 0);

try {
    $pdo = obtenerConexion();
    $consulta = $pdo->prepare(
        'SELECT correoGoogle
           FROM evaluador_google_oauth
          WHERE idUsuario = :idUsuario
          LIMIT 1'
    );
    $consulta->execute([':idUsuario' => $idEvaluador]);
    $correo = $consulta->fetchColumn();
    responder(['ok' => true, 'conectado' => is_string($correo), 'correo' => is_string($correo) ? $correo : null]);
} catch (PDOException $e) {
    error_log('Error al consultar el estado OAuth de Google: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible consultar la cuenta Google conectada.'], 500);
}
