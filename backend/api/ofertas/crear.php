<?php

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/ofertas.php';

requerirPost();
$sesion = requerirRoles(['analista', 'administrador']);

try {
    $pdo = obtenerConexion();
    $validacion = validarOferta($_POST, $pdo);
    if (!$validacion['ok']) {
        responder(['ok' => false, 'mensaje' => $validacion['mensaje']], 400);
    }
    $datos = $validacion['datos'];

    $consulta = $pdo->prepare(
        'INSERT INTO oferta
            (codigo, titulo, idCargo, descripcion, ubicacion, modalidad, fechaPublicacion, fechaCierre,
             vacantes, requisitos, funciones, beneficios, salarioMin, salarioMax, estado, idUsuarioCreador)
         VALUES
            (:codigo, :titulo, :idCargo, :descripcion, :ubicacion, :modalidad, :fechaPublicacion, :fechaCierre,
             :vacantes, :requisitos, :funciones, :beneficios, :salarioMin, :salarioMax, :estado, :idUsuarioCreador)'
    );
    $consulta->execute([
        ':codigo' => generarCodigoOferta($pdo),
        ':titulo' => $datos['titulo'],
        ':idCargo' => $datos['idCargo'],
        ':descripcion' => $datos['descripcion'],
        ':ubicacion' => $datos['ubicacion'],
        ':modalidad' => $datos['modalidad'],
        ':fechaPublicacion' => $datos['fechaPublicacion'],
        ':fechaCierre' => $datos['fechaCierre'],
        ':vacantes' => $datos['vacantes'],
        ':requisitos' => $datos['requisitos'],
        ':funciones' => $datos['funciones'],
        ':beneficios' => $datos['beneficios'],
        ':salarioMin' => $datos['salarioMin'],
        ':salarioMax' => $datos['salarioMax'],
        ':estado' => $datos['estado'],
        ':idUsuarioCreador' => (int) ($sesion['id'] ?? 0),
    ]);
    $id = (int) $pdo->lastInsertId();

    responder([
        'ok' => true,
        'mensaje' => 'Oferta creada correctamente.',
        'oferta' => ofertaPorId($pdo, $id),
    ], 201);
} catch (PDOException $e) {
    error_log('Error al crear oferta: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible crear la oferta.'], 500);
}
