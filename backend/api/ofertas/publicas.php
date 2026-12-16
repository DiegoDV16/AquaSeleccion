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
$pagina = max(1, (int) ($_GET['pagina'] ?? 1));
$porPagina = filter_input(INPUT_GET, 'porPagina', FILTER_VALIDATE_INT);
if ($porPagina === false || $porPagina === null || $porPagina < 1) {
    $porPagina = 4;
}
$porPagina = min(24, $porPagina);

try {
    $pdo = obtenerConexion();

    if ($id !== false && $id !== null) {
        $oferta = ofertaPorId($pdo, (int) $id);

        if (!$oferta || $oferta['estado'] !== 'publicada') {
            responder(['ok' => false, 'mensaje' => 'La oferta no existe o no esta publicada.'], 404);
        }

        responder(['ok' => true, 'oferta' => $oferta]);
    }

    $where = "o.estado = 'publicada'
              AND (o.fechaCierre IS NULL OR o.fechaCierre >= CURDATE())
              AND (o.fechaPublicacion IS NULL OR o.fechaPublicacion <= CURDATE())";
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

    $desdeTablas = "FROM oferta o
           INNER JOIN cargo c ON c.idCargo = o.idCargo
           INNER JOIN familiacargo f ON f.idFamiliaCargo = c.idFamiliaCargo
          WHERE {$where}";

    $conteo = $pdo->prepare("SELECT COUNT(*) {$desdeTablas}");
    $conteo->execute($parametros);
    $total = (int) $conteo->fetchColumn();
    $totalPaginas = max(1, (int) ceil($total / $porPagina));
    $pagina = min($pagina, $totalPaginas);
    $desde = $total === 0 ? 0 : (($pagina - 1) * $porPagina) + 1;
    $hasta = min($pagina * $porPagina, $total);

    $consulta = $pdo->prepare(
        "SELECT o.*, c.cargo, c.idFamiliaCargo, f.familiaCargo
           {$desdeTablas}
          ORDER BY (o.fechaPublicacion IS NULL) ASC,
                   o.fechaPublicacion DESC,
                   o.creadoEn DESC,
                   o.idOferta DESC
          LIMIT :limite OFFSET :desplazamiento"
    );
    foreach ($parametros as $clave => $valor) {
        $consulta->bindValue($clave, $valor);
    }
    $consulta->bindValue(':limite', $porPagina, PDO::PARAM_INT);
    $consulta->bindValue(':desplazamiento', ($pagina - 1) * $porPagina, PDO::PARAM_INT);
    $consulta->execute();
    $ofertas = array_map('normalizarOferta', $consulta->fetchAll());

    responder([
        'ok' => true,
        'ofertas' => $ofertas,
        'paginacion' => [
            'pagina' => $pagina,
            'porPagina' => $porPagina,
            'total' => $total,
            'totalPaginas' => $totalPaginas,
            'desde' => $desde,
            'hasta' => $hasta,
        ],
    ]);
} catch (PDOException $e) {
    error_log('Error al consultar ofertas publicas: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible consultar las ofertas.'], 500);
}
