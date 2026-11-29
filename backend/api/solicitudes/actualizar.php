<?php

/**
 * Actualiza la asignacion de una solicitud antes de que el Evaluador la evalue.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/historial.php';

requerirPost();
$sesion = requerirRoles(['analista']);
$idAnalista = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);
$idEvaluador = filter_var($_POST['idEvaluador'] ?? null, FILTER_VALIDATE_INT);
$prioridad = trim((string) ($_POST['prioridad'] ?? 'normal'));
$observaciones = trim((string) ($_POST['observaciones'] ?? ''));

if ($idAnalista < 1) {
    responder(['ok' => false, 'mensaje' => 'No se pudo identificar al Analista autenticado.'], 401);
}

if ($idSolicitud === false || $idSolicitud < 1) {
    responder(['ok' => false, 'mensaje' => 'La solicitud indicada no es valida.'], 400);
}

if ($idEvaluador === false || $idEvaluador < 1) {
    responder(['ok' => false, 'mensaje' => 'Selecciona un evaluador responsable.'], 400);
}

if (!in_array($prioridad, ['baja', 'normal', 'alta'], true)) {
    responder(['ok' => false, 'mensaje' => 'La prioridad seleccionada no es valida.'], 400);
}

if (mb_strlen($observaciones, 'UTF-8') > 250) {
    responder(['ok' => false, 'mensaje' => 'Las observaciones no pueden superar los 250 caracteres.'], 400);
}

try {
    $pdo = obtenerConexion();
    $pdo->beginTransaction();

    $solicitud = $pdo->prepare(
        'SELECT s.estadoSolicitudEvaluacion,
                s.idUsuario AS idEvaluadorActual,
                s.prioridad,
                s.Observaciones,
                s.fechaAsignacion,
                c.idCandidato,
                c.idCargo,
                c.idUsuario AS idUsuarioCandidato,
                actual.nombres AS evaluadorActualNombres,
                actual.apellidoPaterno AS evaluadorActualApellidoPaterno,
                actual.apellidoMaterno AS evaluadorActualApellidoMaterno
           FROM solicitudevaluacion s
           INNER JOIN candidato c ON c.idCandidato = s.idCandidato
           LEFT JOIN usuario actual ON actual.idUsuario = s.idUsuario
          WHERE s.idSolicitudEvaluacion = :idSolicitud
          FOR UPDATE'
    );
    $solicitud->execute([':idSolicitud' => $idSolicitud]);
    $fila = $solicitud->fetch();

    if (!$fila) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'La solicitud indicada no existe.'], 404);
    }

    if (!in_array($fila['estadoSolicitudEvaluacion'], ['pendiente', 'en_proceso'], true)) {
        $pdo->rollBack();
        responder([
            'ok' => false,
            'mensaje' => 'Solo se pueden modificar solicitudes que el Evaluador aun no haya enviado como evaluadas.',
        ], 409);
    }

    $evaluador = $pdo->prepare(
        'SELECT idUsuario, nombres, apellidoPaterno, apellidoMaterno, correo
           FROM usuario
          WHERE idUsuario = :idEvaluador
            AND idRol = 3
            AND estado = 1
          LIMIT 1
          FOR UPDATE'
    );
    $evaluador->execute([':idEvaluador' => $idEvaluador]);
    $evaluadorFila = $evaluador->fetch();

    if (!$evaluadorFila) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'El Evaluador seleccionado no existe o no esta activo.'], 400);
    }

    $idEvaluadorActual = (int) $fila['idEvaluadorActual'];
    $prioridadActual = (string) $fila['prioridad'];
    $observacionesActuales = (string) ($fila['Observaciones'] ?? '');
    $evaluadorCambio = $idEvaluadorActual !== (int) $idEvaluador;
    $prioridadCambio = $prioridadActual !== $prioridad;
    $observacionesCambio = $observacionesActuales !== $observaciones;

    if (!$evaluadorCambio && !$prioridadCambio && !$observacionesCambio) {
        $pdo->commit();
        responder([
            'ok' => true,
            'mensaje' => 'La solicitud no tenia cambios pendientes.',
            'idEvaluador' => (int) $evaluadorFila['idUsuario'],
            'nombreEvaluador' => trim(
                (string) $evaluadorFila['nombres'] . ' '
                . (string) $evaluadorFila['apellidoPaterno'] . ' '
                . (string) $evaluadorFila['apellidoMaterno']
            ),
            'correoEvaluador' => (string) $evaluadorFila['correo'],
            'prioridad' => $prioridad,
            'observaciones' => $observaciones,
            'fechaAsignacion' => (string) $fila['fechaAsignacion'],
        ]);
    }

    $sqlFechaAsignacion = $evaluadorCambio ? ', fechaAsignacion = CURDATE()' : '';
    $actualizar = $pdo->prepare(
        'UPDATE solicitudevaluacion
            SET idUsuario = :idEvaluador,
                prioridad = :prioridad,
                Observaciones = :observaciones'
            . $sqlFechaAsignacion
            . ' WHERE idSolicitudEvaluacion = :idSolicitud'
    );
    $actualizar->execute([
        ':idEvaluador' => $idEvaluador,
        ':prioridad' => $prioridad,
        ':observaciones' => $observaciones,
        ':idSolicitud' => $idSolicitud,
    ]);

    $nombreEvaluador = trim(
        (string) $evaluadorFila['nombres'] . ' '
        . (string) $evaluadorFila['apellidoPaterno'] . ' '
        . (string) $evaluadorFila['apellidoMaterno']
    );
    $cambios = [];
    if ($evaluadorCambio) {
        $nombreAnterior = trim(
            (string) ($fila['evaluadorActualNombres'] ?? '') . ' '
            . (string) ($fila['evaluadorActualApellidoPaterno'] ?? '') . ' '
            . (string) ($fila['evaluadorActualApellidoMaterno'] ?? '')
        );
        $cambios[] = 'Evaluador reasignado de '
            . ($nombreAnterior !== '' ? $nombreAnterior : 'usuario ' . $idEvaluadorActual)
            . ' a ' . $nombreEvaluador . '.';
    }
    if ($prioridadCambio) {
        $cambios[] = 'Prioridad cambiada de ' . $prioridadActual . ' a ' . $prioridad . '.';
    }
    if ($observacionesCambio) {
        $cambios[] = 'Observaciones actualizadas.';
    }

    registrarHistorial($pdo, [
        'idSolicitud' => (int) $idSolicitud,
        'idCandidato' => (int) $fila['idCandidato'],
        'idCargo' => (int) $fila['idCargo'],
        'tipoGestion' => $fila['idUsuarioCandidato'] === null ? 'externa' : 'interna',
        'accion' => $evaluadorCambio ? 'Evaluador reasignado' : 'Solicitud actualizada',
        'detalle' => implode(' ', $cambios),
        'idUsuario' => $idAnalista,
        'estado' => 'pendiente',
    ]);

    $fechaAsignacion = $evaluadorCambio
        ? (string) $pdo->query('SELECT CURDATE()')->fetchColumn()
        : (string) $fila['fechaAsignacion'];
    $pdo->commit();

    responder([
        'ok' => true,
        'mensaje' => 'Solicitud actualizada correctamente.',
        'idEvaluador' => (int) $evaluadorFila['idUsuario'],
        'nombreEvaluador' => $nombreEvaluador,
        'correoEvaluador' => (string) $evaluadorFila['correo'],
        'prioridad' => $prioridad,
        'observaciones' => $observaciones,
        'fechaAsignacion' => $fechaAsignacion,
    ]);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Error al actualizar solicitud: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible actualizar la solicitud.'], 500);
}
