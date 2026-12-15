<?php

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';

requerirPost();
requerirRoles(['administrador', 'analista', 'jefatura']);

$idCandidato = filter_var($_POST['idCandidato'] ?? null, FILTER_VALIDATE_INT);
if ($idCandidato === false || $idCandidato < 1) {
    responder(['ok' => false, 'mensaje' => 'Candidato no valido.'], 400);
}

try {
    $pdo = obtenerConexion();
    $consulta = $pdo->prepare(
        'SELECT carpetaPostulacion, codigoSeguimiento, idOferta
           FROM candidato
          WHERE idCandidato = :idCandidato
          LIMIT 1'
    );
    $consulta->execute([':idCandidato' => $idCandidato]);
    $fila = $consulta->fetch();
    if (!$fila) {
        responder(['ok' => false, 'mensaje' => 'Candidato no encontrado.'], 404);
    }

    $carpeta = trim((string) ($fila['carpetaPostulacion'] ?? ''));
    $archivos = [];
    if ($carpeta !== '') {
        $directorio = __DIR__ . '/../../' . $carpeta;
        if (is_dir($directorio)) {
            foreach (scandir($directorio) ?: [] as $archivo) {
                if ($archivo === '.' || $archivo === '..') continue;
                $ruta = $directorio . DIRECTORY_SEPARATOR . $archivo;
                if (is_file($ruta)) {
                    $archivos[] = [
                        'nombre' => $archivo,
                        'tamano' => filesize($ruta),
                        'actualizadoEn' => date('Y-m-d H:i:s', filemtime($ruta) ?: time()),
                    ];
                }
            }
        }
    }

    responder([
        'ok' => true,
        'codigoSeguimiento' => $fila['codigoSeguimiento'],
        'idOferta' => $fila['idOferta'] === null ? null : (int) $fila['idOferta'],
        'carpetaPostulacion' => $carpeta !== '' ? $carpeta : null,
        'archivos' => $archivos,
    ]);
} catch (PDOException $e) {
    error_log('Error al consultar expediente: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible consultar la carpeta privada.'], 500);
}
