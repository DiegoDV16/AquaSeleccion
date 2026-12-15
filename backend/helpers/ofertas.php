<?php

declare(strict_types=1);

function normalizarOferta(array $fila): array
{
    return [
        'id' => (int) ($fila['idOferta'] ?? 0),
        'codigo' => (string) ($fila['codigo'] ?? ''),
        'titulo' => (string) ($fila['titulo'] ?? ''),
        'idCargo' => (int) ($fila['idCargo'] ?? 0),
        'cargo' => (string) ($fila['cargo'] ?? ''),
        'idFamiliaCargo' => (int) ($fila['idFamiliaCargo'] ?? 0),
        'familiaCargo' => (string) ($fila['familiaCargo'] ?? ''),
        'descripcion' => (string) ($fila['descripcion'] ?? ''),
        'ubicacion' => (string) ($fila['ubicacion'] ?? ''),
        'modalidad' => (string) ($fila['modalidad'] ?? ''),
        'fechaPublicacion' => $fila['fechaPublicacion'] ?? null,
        'fechaCierre' => $fila['fechaCierre'] ?? null,
        'vacantes' => (int) ($fila['vacantes'] ?? 0),
        'requisitos' => (string) ($fila['requisitos'] ?? ''),
        'funciones' => (string) ($fila['funciones'] ?? ''),
        'beneficios' => (string) ($fila['beneficios'] ?? ''),
        'salarioMin' => $fila['salarioMin'] === null ? null : (int) $fila['salarioMin'],
        'salarioMax' => $fila['salarioMax'] === null ? null : (int) $fila['salarioMax'],
        'estado' => (string) ($fila['estado'] ?? 'borrador'),
        'creadoEn' => $fila['creadoEn'] ?? null,
        'actualizadoEn' => $fila['actualizadoEn'] ?? null,
    ];
}

function estadosOfertaValidos(): array
{
    return ['borrador', 'publicada', 'despublicada', 'cerrada'];
}

function ofertaEstadoValido(string $estado): bool
{
    return in_array($estado, estadosOfertaValidos(), true);
}

function ofertaPorId(PDO $pdo, int $id): ?array
{
    $consulta = $pdo->prepare(
        "SELECT o.*, c.cargo, c.idFamiliaCargo, f.familiaCargo
           FROM oferta o
           INNER JOIN cargo c ON c.idCargo = o.idCargo
           INNER JOIN familiacargo f ON f.idFamiliaCargo = c.idFamiliaCargo
          WHERE o.idOferta = :id
          LIMIT 1"
    );
    $consulta->execute([':id' => $id]);
    $fila = $consulta->fetch();

    return $fila ? normalizarOferta($fila) : null;
}

function generarCodigoOferta(PDO $pdo): string
{
    for ($intento = 0; $intento < 5; $intento++) {
        $codigo = 'OF-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
        $consulta = $pdo->prepare('SELECT 1 FROM oferta WHERE codigo = :codigo LIMIT 1');
        $consulta->execute([':codigo' => $codigo]);

        if (!$consulta->fetchColumn()) {
            return $codigo;
        }
    }

    throw new RuntimeException('No fue posible generar un codigo de oferta unico.');
}

function validarOferta(array $datos, PDO $pdo): array
{
    $titulo = trim((string) ($datos['titulo'] ?? ''));
    $idCargo = filter_var($datos['idCargo'] ?? null, FILTER_VALIDATE_INT);
    $ubicacion = trim((string) ($datos['ubicacion'] ?? ''));
    $modalidad = trim((string) ($datos['modalidad'] ?? ''));
    $vacantes = filter_var($datos['vacantes'] ?? null, FILTER_VALIDATE_INT);
    $estado = trim((string) ($datos['estado'] ?? 'borrador'));
    $fechaPublicacion = trim((string) ($datos['fechaPublicacion'] ?? ''));
    $fechaCierre = trim((string) ($datos['fechaCierre'] ?? ''));
    $salarioMin = trim((string) ($datos['salarioMin'] ?? ''));
    $salarioMax = trim((string) ($datos['salarioMax'] ?? ''));

    if ($titulo === '' || mb_strlen($titulo, 'UTF-8') > 150) {
        return ['ok' => false, 'mensaje' => 'Ingresa un titulo de oferta de hasta 150 caracteres.'];
    }
    if ($idCargo === false || $idCargo < 1) {
        return ['ok' => false, 'mensaje' => 'Selecciona un cargo valido para la oferta.'];
    }
    if ($ubicacion === '' || mb_strlen($ubicacion, 'UTF-8') > 100) {
        return ['ok' => false, 'mensaje' => 'Ingresa una ubicacion de hasta 100 caracteres.'];
    }
    if ($modalidad === '' || mb_strlen($modalidad, 'UTF-8') > 30) {
        return ['ok' => false, 'mensaje' => 'Ingresa una modalidad valida.'];
    }
    if ($vacantes === false || $vacantes < 1 || $vacantes > 999) {
        return ['ok' => false, 'mensaje' => 'Ingresa una cantidad de vacantes valida.'];
    }
    if (!ofertaEstadoValido($estado)) {
        return ['ok' => false, 'mensaje' => 'El estado de la oferta no es valido.'];
    }

    $cargo = $pdo->prepare('SELECT idCargo FROM cargo WHERE idCargo = :idCargo LIMIT 1');
    $cargo->execute([':idCargo' => (int) $idCargo]);
    if (!$cargo->fetchColumn()) {
        return ['ok' => false, 'mensaje' => 'El cargo seleccionado no existe.'];
    }

    foreach (['fechaPublicacion' => $fechaPublicacion, 'fechaCierre' => $fechaCierre] as $campo => $fecha) {
        if ($fecha !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
            return ['ok' => false, 'mensaje' => 'La ' . $campo . ' no tiene un formato valido.'];
        }
    }
    if ($fechaPublicacion !== '' && $fechaCierre !== '' && $fechaCierre < $fechaPublicacion) {
        return ['ok' => false, 'mensaje' => 'La fecha de cierre no puede ser anterior a la publicacion.'];
    }
    if ($estado === 'publicada' && $fechaPublicacion === '') {
        $fechaPublicacion = date('Y-m-d');
    }

    $min = $salarioMin === '' ? null : filter_var($salarioMin, FILTER_VALIDATE_INT);
    $max = $salarioMax === '' ? null : filter_var($salarioMax, FILTER_VALIDATE_INT);
    if (($salarioMin !== '' && ($min === false || $min < 0))
        || ($salarioMax !== '' && ($max === false || $max < 0))
        || ($min !== null && $max !== null && $min > $max)) {
        return ['ok' => false, 'mensaje' => 'Revisa el rango salarial.'];
    }

    return [
        'ok' => true,
        'datos' => [
            'titulo' => $titulo,
            'idCargo' => (int) $idCargo,
            'descripcion' => trim((string) ($datos['descripcion'] ?? '')),
            'ubicacion' => $ubicacion,
            'modalidad' => $modalidad,
            'fechaPublicacion' => $fechaPublicacion === '' ? null : $fechaPublicacion,
            'fechaCierre' => $fechaCierre === '' ? null : $fechaCierre,
            'vacantes' => (int) $vacantes,
            'requisitos' => trim((string) ($datos['requisitos'] ?? '')),
            'funciones' => trim((string) ($datos['funciones'] ?? '')),
            'beneficios' => trim((string) ($datos['beneficios'] ?? '')),
            'salarioMin' => $min === false || $min === null ? null : (int) $min,
            'salarioMax' => $max === false || $max === null ? null : (int) $max,
            'estado' => $estado,
        ],
    ];
}

