<?php

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/respuesta.php';
require_once __DIR__ . '/../../helpers/ofertas.php';

$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
$q = trim((string) ($_GET['q'] ?? ''));
$idFamilia = filter_input(INPUT_GET, 'familia', FILTER_VALIDATE_INT);
$modalidad = trim((string) ($_GET['modalidad'] ?? ''));
$ubicacion = trim((string) ($_GET['ubicacion'] ?? ''));

try {
    $pdo = obtenerConexion();

    if ($id !== false && $id !== null) {
        $oferta = ofertaPorId($pdo, (int) $id);

        if (!$oferta || $oferta['estado'] !== 'publicada') {
            responder(['ok' => false, 'mensaje' => 'La oferta no existe o no esta publicada.'], 404);
        }

        responder(['ok' => true, 'oferta' => $oferta]);
    }

    $where = "o.estado = 'publicada' AND (o.fechaCierre IS NULL OR o.fechaCierre >= CURDATE())";
    $parametros = [];

    if ($q !== '') {
        $where .= " AND (
            LOWER(o.titulo) LIKE :qTitulo
            OR LOWER(o.descripcion) LIKE :qDescripcion
            OR LOWER(c.cargo) LIKE :qCargo
            OR LOWER(f.familiaCargo) LIKE :qFamilia
            OR LOWER(o.ubicacion) LIKE :qUbicacion
        )";
        $valor = '%' . mb_strtolower($q, 'UTF-8') . '%';
        $parametros += [
            ':qTitulo' => $valor,
            ':qDescripcion' => $valor,
            ':qCargo' => $valor,
            ':qFamilia' => $valor,
            ':qUbicacion' => $valor,
        ];
    }
    if ($idFamilia !== false && $idFamilia !== null) {
        $where .= ' AND c.idFamiliaCargo = :idFamilia';
        $parametros[':idFamilia'] = (int) $idFamilia;
    }
    if ($modalidad !== '') {
        $where .= ' AND LOWER(o.modalidad) = :modalidad';
        $parametros[':modalidad'] = mb_strtolower($modalidad, 'UTF-8');
    }
    if ($ubicacion !== '') {
        $where .= ' AND LOWER(o.ubicacion) LIKE :ubicacion';
        $parametros[':ubicacion'] = '%' . mb_strtolower($ubicacion, 'UTF-8') . '%';
    }

    $consulta = $pdo->prepare(
        "SELECT o.*, c.cargo, c.idFamiliaCargo, f.familiaCargo
           FROM oferta o
           INNER JOIN cargo c ON c.idCargo = o.idCargo
           INNER JOIN familiacargo f ON f.idFamiliaCargo = c.idFamiliaCargo
          WHERE {$where}
          ORDER BY o.fechaPublicacion DESC, o.idOferta DESC"
    );
    $consulta->execute($parametros);
    $ofertas = array_map('normalizarOferta', $consulta->fetchAll());

    responder(['ok' => true, 'ofertas' => $ofertas]);
} catch (PDOException $e) {
    error_log('Error al consultar ofertas publicas: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible consultar las ofertas.'], 500);
}
