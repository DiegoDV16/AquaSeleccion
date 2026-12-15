<?php

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';

requerirPost();
requerirRoles(['administrador', 'analista', 'jefatura']);

$idCandidato = filter_var($_POST['idCandidato'] ?? null, FILTER_VALIDATE_INT);
$archivo = basename(trim((string) ($_POST['archivo'] ?? '')));

if ($idCandidato === false || $idCandidato < 1 || $archivo === '' || $archivo !== trim((string) ($_POST['archivo'] ?? ''))) {
    responder(['ok' => false, 'mensaje' => 'El archivo solicitado no es valido.'], 400);
}

try {
    $pdo = obtenerConexion();
    $consulta = $pdo->prepare(
        'SELECT carpetaPostulacion FROM candidato WHERE idCandidato = :idCandidato LIMIT 1'
    );
    $consulta->execute([':idCandidato' => $idCandidato]);
    $carpeta = trim((string) $consulta->fetchColumn());
    if ($carpeta === '') {
        responder(['ok' => false, 'mensaje' => 'El candidato no tiene carpeta privada.'], 404);
    }

    $ruta = __DIR__ . '/../../' . $carpeta . DIRECTORY_SEPARATOR . $archivo;
    if (!is_file($ruta)) {
        responder(['ok' => false, 'mensaje' => 'El archivo no existe.'], 404);
    }

    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($ruta) ?: 'application/octet-stream';
    header('Content-Type: ' . $mime);
    header('Content-Disposition: attachment; filename="' . rawurlencode($archivo) . '"');
    header('Content-Length: ' . (string) filesize($ruta));
    readfile($ruta);
    exit;
} catch (PDOException $e) {
    error_log('Error al descargar archivo del expediente: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible descargar el archivo.'], 500);
}
