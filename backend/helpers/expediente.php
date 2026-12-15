<?php

declare(strict_types=1);

function guardarArchivoExpediente(PDO $pdo, int $idCandidato, string $nombreArchivo, string $contenido): bool
{
    $consulta = $pdo->prepare(
        'SELECT carpetaPostulacion FROM candidato WHERE idCandidato = :idCandidato LIMIT 1'
    );
    $consulta->execute([':idCandidato' => $idCandidato]);
    $carpeta = trim((string) $consulta->fetchColumn());

    if ($carpeta === '') {
        return false;
    }

    $directorio = __DIR__ . '/../' . $carpeta;
    if (!is_dir($directorio) && !mkdir($directorio, 0750, true) && !is_dir($directorio)) {
        return false;
    }

    $nombreSeguro = preg_replace('/[^a-zA-Z0-9._-]+/', '-', $nombreArchivo) ?? 'archivo.txt';
    $ruta = $directorio . DIRECTORY_SEPARATOR . $nombreSeguro;
    if (file_put_contents($ruta, $contenido, LOCK_EX) === false) {
        error_log('No se pudo escribir el archivo del expediente: ' . $ruta);
        return false;
    }

    return true;
}
