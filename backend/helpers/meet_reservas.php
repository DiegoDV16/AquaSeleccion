<?php

declare(strict_types=1);

function obtenerSolicitudMeet(PDO $pdo, int $idSolicitud, int $idEvaluador): ?array
{
    $consulta = $pdo->prepare(
        'SELECT s.idSolicitudEvaluacion,
                s.estadoSolicitudEvaluacion,
                s.idEventoGoogle,
                s.urlMeet,
                s.fechaEntrevista,
                s.horaEntrevista,
                s.estadoReserva,
                s.reservaActualizadaEn,
                c.nombres,
                c.apellidoPaterno,
                c.apellidoMaterno,
                c.correo AS correoPostulante,
                u.correo AS correoEvaluador
           FROM solicitudevaluacion s
           INNER JOIN candidato c ON c.idCandidato = s.idCandidato
           INNER JOIN usuario u ON u.idUsuario = s.idUsuario
          WHERE s.idSolicitudEvaluacion = :idSolicitud
            AND s.idUsuario = :idEvaluador
          LIMIT 1'
    );
    $consulta->execute([
        ':idSolicitud' => $idSolicitud,
        ':idEvaluador' => $idEvaluador,
    ]);
    $fila = $consulta->fetch();

    return $fila ?: null;
}

function validarFechaHoraMeet(string $fecha, string $hora): ?array
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha) || !preg_match('/^\d{2}:\d{2}$/', $hora)) {
        return null;
    }

    $inicio = DateTimeImmutable::createFromFormat(
        '!Y-m-d H:i',
        $fecha . ' ' . $hora,
        new DateTimeZone('America/Santiago')
    );

    if (!$inicio) {
        return null;
    }

    return ['inicio' => $inicio, 'fecha' => $fecha, 'hora' => $hora];
}

function reservaMeetRespuesta(array $fila): array
{
    return [
        'idEventoGoogle' => $fila['idEventoGoogle'] ?: null,
        'urlMeet' => $fila['urlMeet'] ?: null,
        'fechaEntrevista' => $fila['fechaEntrevista'] ?: null,
        'horaEntrevista' => $fila['horaEntrevista'] ?: null,
        'estadoReserva' => $fila['estadoReserva'] ?: 'sin_reserva',
        'actualizadaEn' => $fila['reservaActualizadaEn'] ?: null,
    ];
}
