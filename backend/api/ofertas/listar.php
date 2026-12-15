<?php

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/ofertas.php';

requerirRoles(['analista', 'administrador']);

$q = trim((string) ($_GET['q'] ?? ''));
$estado = trim((string) ($_GET['estado'] ?? ''));

try {
    $pdo = obtenerConexion();
    $where = '1 = 1';
    $parametros = [];

    if ($q !== '') {
        $where .= ' AND (LOWER(o.titulo) LIKE :q OR LOWER(c.cargo) LIKE :q OR LOWER(f.familiaCargo) LIKE :q)';
        $parametros[':q'] = '%' . mb_strtolower($q, 'UTF-8') . '%';
    }
    if ($estado !== '' && ofertaEstadoValido($estado)) {
        $where .= ' AND o.estado = :estado';
        $parametros[':estado'] = $estado;
    }

    $consulta = $pdo->prepare(
        "SELECT o.*, c.cargo, c.idFamiliaCargo, f.familiaCargo
           FROM oferta o
           INNER JOIN cargo c ON c.idCargo = o.idCargo
           INNER JOIN familiacargo f ON f.idFamiliaCargo = c.idFamiliaCargo
          WHERE {$where}
          ORDER BY o.idOferta DESC"
    );
    $consulta->execute($parametros);

    responder(['ok' => true, 'ofertas' => array_map('normalizarOferta', $consulta->fetchAll())]);
} catch (PDOException $e) {
    error_log('Error al listar ofertas: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible listar las ofertas.'], 500);
}
