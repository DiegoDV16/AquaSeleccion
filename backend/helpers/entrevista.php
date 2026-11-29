<?php

declare(strict_types=1);

function rutaAudioEntrevista(string $rutaRelativa, bool $permitirInexistente = false): string
{
    if (!preg_match('/^entrevistas\/[a-f0-9]{40}\.(mp3|m4a|wav|webm|ogg|mp4)$/', $rutaRelativa)) {
        throw new RuntimeException('La ruta de grabacion no es valida.');
    }

    $directorio = realpath(__DIR__ . '/../uploads/entrevistas');
    $ruta = realpath(__DIR__ . '/../uploads/' . $rutaRelativa);

    if ($directorio === false) {
        throw new RuntimeException('No se encontro el directorio de grabaciones.');
    }

    if ($ruta === false && $permitirInexistente) {
        $ruta = $directorio . DIRECTORY_SEPARATOR . basename($rutaRelativa);
    }

    if (
        $ruta === false
        || !str_starts_with($ruta, $directorio . DIRECTORY_SEPARATOR)
        || (!$permitirInexistente && !is_file($ruta))
        || ($permitirInexistente && is_link($ruta))
        || ($permitirInexistente && file_exists($ruta) && !is_file($ruta))
    ) {
        throw new RuntimeException('No se encontro la grabacion solicitada.');
    }

    return $ruta;
}

/**
 * Confirma que la solicitud pertenece al Evaluador autenticado.
 */
function requerirSolicitudEvaluador(PDO $pdo, int $idEvaluador, int $idSolicitud): void
{
    $consulta = $pdo->prepare(
        'SELECT idSolicitudEvaluacion
           FROM solicitudevaluacion
          WHERE idSolicitudEvaluacion = :idSolicitud
            AND idUsuario = :idEvaluador
          LIMIT 1'
    );
    $consulta->execute([
        ':idSolicitud' => $idSolicitud,
        ':idEvaluador' => $idEvaluador,
    ]);

    if (!$consulta->fetchColumn()) {
        responder(['ok' => false, 'mensaje' => 'La solicitud no existe o no esta asignada a tu usuario.'], 404);
    }
}
