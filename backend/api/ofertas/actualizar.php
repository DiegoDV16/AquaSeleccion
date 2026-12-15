<?php

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/ofertas.php';

requerirPost();
requerirRoles(['analista', 'administrador']);

$id = filter_var($_POST['idOferta'] ?? null, FILTER_VALIDATE_INT);
if ($id === false || $id < 1) {
    responder(['ok' => false, 'mensaje' => 'Falta el identificador de la oferta.'], 400);
}

try {
    $pdo = obtenerConexion();
    $actual = ofertaPorId($pdo, (int) $id);
    if (!$actual) {
        responder(['ok' => false, 'mensaje' => 'La oferta no existe.'], 404);
    }

    $validacion = validarOferta($_POST, $pdo);
    if (!$validacion['ok']) {
        responder(['ok' => false, 'mensaje' => $validacion['mensaje']], 400);
    }
    $datos = $validacion['datos'];

    $consulta = $pdo->prepare(
        'UPDATE oferta
            SET titulo = :titulo,
                idCargo = :idCargo,
                descripcion = :descripcion,
                ubicacion = :ubicacion,
                modalidad = :modalidad,
                fechaPublicacion = :fechaPublicacion,
                fechaCierre = :fechaCierre,
                vacantes = :vacantes,
                requisitos = :requisitos,
                funciones = :funciones,
                beneficios = :beneficios,
                salarioMin = :salarioMin,
                salarioMax = :salarioMax,
                estado = :estado
          WHERE idOferta = :idOferta'
    );
    $consulta->execute([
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
        ':idOferta' => (int) $id,
    ]);

    responder([
        'ok' => true,
        'mensaje' => 'Oferta actualizada correctamente.',
        'oferta' => ofertaPorId($pdo, (int) $id),
    ]);
} catch (PDOException $e) {
    error_log('Error al actualizar oferta: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible actualizar la oferta.'], 500);
}
