<?php

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';

requerirPost();
requerirRoles(['analista', 'administrador']);

$busqueda = trim((string) ($_POST['q'] ?? ''));
if (mb_strlen($busqueda, 'UTF-8') > 100) {
    $busqueda = mb_substr($busqueda, 0, 100, 'UTF-8');
}

try {
    $pdo = obtenerConexion();
    $where = "t.estado = 'activo'";
    $parametros = [];

    if ($busqueda !== '') {
        $where .= " AND (
            CONCAT_WS(' ', t.nombres, t.apellidoPaterno, t.apellidoMaterno) LIKE :qNombre
            OR t.rut LIKE :qRut
            OR t.correo LIKE :qCorreo
            OR c.cargo LIKE :qCargo
            OR fc.familiaCargo LIKE :qFamilia
        )";
        $valor = '%' . $busqueda . '%';
        $parametros = [
            ':qNombre' => $valor,
            ':qRut' => $valor,
            ':qCorreo' => $valor,
            ':qCargo' => $valor,
            ':qFamilia' => $valor,
        ];
    }

    $consulta = $pdo->prepare(
        "SELECT t.idTrabajador,
                t.rut,
                t.nombres,
                t.apellidoPaterno,
                t.apellidoMaterno,
                t.correo,
                t.telefono,
                c.idCargo,
                c.cargo,
                c.idFamiliaCargo,
                fc.familiaCargo,
                t.unidad,
                t.fechaIngreso,
                t.estado
           FROM trabajador t
           INNER JOIN cargo c ON c.idCargo = t.idCargo
           INNER JOIN familiacargo fc ON fc.idFamiliaCargo = c.idFamiliaCargo
          WHERE {$where}
          ORDER BY t.apellidoPaterno, t.apellidoMaterno, t.nombres
          LIMIT 25"
    );
    $consulta->execute($parametros);

    $trabajadores = array_map(static function (array $fila): array {
        return [
            'id' => (int) $fila['idTrabajador'],
            'idTrabajador' => (int) $fila['idTrabajador'],
            'rut' => (string) $fila['rut'],
            'nombres' => (string) $fila['nombres'],
            'apellidoPaterno' => (string) $fila['apellidoPaterno'],
            'apellidoMaterno' => (string) $fila['apellidoMaterno'],
            'nombreCompleto' => trim(
                $fila['nombres'] . ' ' . $fila['apellidoPaterno'] . ' ' . $fila['apellidoMaterno']
            ),
            'correo' => (string) $fila['correo'],
            'telefono' => (string) $fila['telefono'],
            'idCargo' => (int) $fila['idCargo'],
            'cargo' => (string) $fila['cargo'],
            'idFamiliaCargo' => (int) $fila['idFamiliaCargo'],
            'familiaCargo' => (string) $fila['familiaCargo'],
            'unidad' => (string) $fila['unidad'],
            'fechaIngreso' => $fila['fechaIngreso'] ?? null,
            'estado' => (string) $fila['estado'],
        ];
    }, $consulta->fetchAll());

    responder(['ok' => true, 'trabajadores' => $trabajadores]);
} catch (PDOException $e) {
    error_log('Error al buscar trabajadores: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible buscar trabajadores.'], 500);
}
