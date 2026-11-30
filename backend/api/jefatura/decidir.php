<?php

/**
 * Guarda la decision final de Jefatura para una solicitud revisada.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/historial.php';
require_once __DIR__ . '/../../helpers/correo_decision.php';

requerirPost();
$sesion = requerirRoles(['jefatura']);
$idJefatura = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);
$decision = trim((string) ($_POST['decision'] ?? ''));
$observaciones = trim((string) ($_POST['observaciones'] ?? ''));

if ($idJefatura < 1 || $idSolicitud === false || $idSolicitud < 1 || !in_array($decision, ['aceptar', 'rechazar'], true)) {
    responder(['ok' => false, 'mensaje' => 'La decision indicada no es valida.'], 400);
}
if (mb_strlen($observaciones, 'UTF-8') < 10 || mb_strlen($observaciones, 'UTF-8') > 1000) {
    responder(['ok' => false, 'mensaje' => 'Explica la decision con al menos 10 caracteres.'], 400);
}

$estadoFinal = $decision === 'aceptar' ? 'seleccionado' : 'rechazado';

try {
    $pdo = obtenerConexion();
    $pdo->beginTransaction();
    $consulta = $pdo->prepare(
        'SELECT s.idCandidato,
                s.estadoSolicitudEvaluacion,
                s.fechaSolicitud,
                s.fechaAsignacion,
                c.idCargo,
                c.idUsuario AS idUsuarioCandidato,
                c.nombres,
                c.apellidoPaterno,
                c.apellidoMaterno,
                c.correo,
                c.telefono,
                ca.cargo,
                fc.familiaCargo
           FROM solicitudevaluacion s
           INNER JOIN candidato c ON c.idCandidato = s.idCandidato
           INNER JOIN cargo ca ON ca.idCargo = c.idCargo
           INNER JOIN familiacargo fc ON fc.idFamiliaCargo = ca.idFamiliaCargo
          WHERE s.idSolicitudEvaluacion = :idSolicitud
          FOR UPDATE'
    );
    $consulta->execute([':idSolicitud' => $idSolicitud]);
    $fila = $consulta->fetch();

    if (!$fila || $fila['estadoSolicitudEvaluacion'] !== 'pendiente_jefatura') {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'La solicitud no esta pendiente de decision de Jefatura.'], 409);
    }

    $guardar = $pdo->prepare(
        'INSERT INTO decision_jefatura
            (idSolicitudEvaluacion, idUsuario, decision, observaciones)
         VALUES
            (:idSolicitud, :idUsuario, :decision, :observaciones)'
    );
    $guardar->execute([
        ':idSolicitud' => $idSolicitud,
        ':idUsuario' => $idJefatura,
        ':decision' => $decision,
        ':observaciones' => $observaciones,
    ]);

    $actualizar = $pdo->prepare(
        'UPDATE solicitudevaluacion
            SET estadoSolicitudEvaluacion = :estado
          WHERE idSolicitudEvaluacion = :idSolicitud'
    );
    $actualizar->execute([
        ':estado' => $estadoFinal,
        ':idSolicitud' => $idSolicitud,
    ]);

    registrarHistorial($pdo, [
        'idSolicitud' => (int) $idSolicitud,
        'idCandidato' => (int) $fila['idCandidato'],
        'idCargo' => (int) $fila['idCargo'],
        'tipoGestion' => $fila['idUsuarioCandidato'] === null ? 'externa' : 'interna',
        'accion' => $decision === 'aceptar' ? 'Jefatura aceptó al candidato' : 'Jefatura rechazó al candidato',
        'detalle' => $observaciones,
        'idUsuario' => $idJefatura,
        'estado' => $estadoFinal,
    ]);

    $pdo->commit();

    try {
        $nombreCandidato = trim(implode(' ', array_filter([
            (string) ($fila['nombres'] ?? ''),
            (string) ($fila['apellidoPaterno'] ?? ''),
            (string) ($fila['apellidoMaterno'] ?? ''),
        ])));

        notificarDecisionJefatura([
            'idSolicitud' => (int) $idSolicitud,
            'correo' => (string) ($fila['correo'] ?? ''),
            'telefono' => (string) ($fila['telefono'] ?? ''),
            'nombre' => $nombreCandidato,
            'cargo' => (string) ($fila['cargo'] ?? ''),
            'familia' => (string) ($fila['familiaCargo'] ?? ''),
            'fecha' => date('d-m-Y'),
            'aceptado' => $decision === 'aceptar',
        ]);
    } catch (Throwable $errorCorreo) {
        // La decisión ya quedó registrada: un fallo de correo no la revierte.
        error_log('No se pudo enviar el correo de decision al postulante: ' . $errorCorreo->getMessage());
    }

    responder(['ok' => true, 'estado' => $estadoFinal]);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Error al guardar decision de Jefatura: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible guardar la decision final.'], 500);
}
