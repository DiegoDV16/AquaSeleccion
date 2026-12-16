<?php

/**
 * crear.php
 * POST /backend/api/solicitudes/crear.php
 * El Analista crea una solicitud y la asigna a un Evaluador activo.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/historial.php';
require_once __DIR__ . '/../../helpers/mailer.php';
require_once __DIR__ . '/../../helpers/calendario.php';

requerirPost();
$sesion = requerirRoles(['analista']);

$idCandidato = filter_var($_POST['idCandidato'] ?? null, FILTER_VALIDATE_INT);
$idEvaluador = filter_var($_POST['idEvaluador'] ?? null, FILTER_VALIDATE_INT);
$idAnalista = (int) ($sesion['id'] ?? 0);
$prioridad = trim((string) ($_POST['prioridad'] ?? 'normal'));
$observaciones = trim((string) ($_POST['observaciones'] ?? ''));

if ($idCandidato === false || $idCandidato < 1) {
    responder(['ok' => false, 'mensaje' => 'Selecciona el candidato a evaluar.'], 400);
}

if ($idEvaluador === false || $idEvaluador < 1) {
    responder(['ok' => false, 'mensaje' => 'Selecciona un evaluador responsable.'], 400);
}

if ($idAnalista < 1) {
    responder(['ok' => false, 'mensaje' => 'No se pudo identificar al Analista autenticado.'], 401);
}

if ($prioridad === '') {
    $prioridad = 'normal';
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

    $candidato = $pdo->prepare(
        'SELECT c.idCandidato, c.idUsuario, c.idCargo,
                c.nombres, c.apellidoPaterno, c.apellidoMaterno,
                ca.cargo, fc.familiaCargo
           FROM candidato c
           INNER JOIN cargo ca ON ca.idCargo = c.idCargo
           INNER JOIN familiacargo fc ON fc.idFamiliaCargo = ca.idFamiliaCargo
          WHERE c.idCandidato = :idCandidato
          FOR UPDATE'
    );
    $candidato->execute([':idCandidato' => $idCandidato]);
    $candidatoFila = $candidato->fetch();

    if (!$candidatoFila) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'El candidato indicado no existe.'], 404);
    }

    $evaluador = $pdo->prepare(
        'SELECT idUsuario, nombres, apellidoPaterno, correo
           FROM usuario
          WHERE idUsuario = :idEvaluador AND idRol = 3 AND estado = 1
          LIMIT 1'
    );
    $evaluador->execute([':idEvaluador' => $idEvaluador]);
    $evaluadorFila = $evaluador->fetch();

    if (!$evaluadorFila) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'El evaluador seleccionado no existe o no esta activo.'], 400);
    }

    $duplicada = $pdo->prepare(
        "SELECT idSolicitudEvaluacion
           FROM solicitudevaluacion
          WHERE idCandidato = :idCandidato
            AND estadoSolicitudEvaluacion IN (
                'pendiente', 'en_proceso', 'devuelta_evaluador', 'pendiente_analista', 'aprobada_evaluador', 'pendiente_jefatura'
            )
          LIMIT 1
          FOR UPDATE"
    );
    $duplicada->execute([':idCandidato' => $idCandidato]);

    if ($duplicada->fetchColumn()) {
        $pdo->rollBack();
        responder([
            'ok' => false,
            'mensaje' => 'El candidato ya tiene una solicitud de evaluacion pendiente o en proceso.',
        ], 409);
    }

    $consulta = $pdo->prepare(
        "INSERT INTO solicitudevaluacion
            (idUsuario, idCandidato, estadoSolicitudEvaluacion, prioridad, fechaSolicitud, fechaAsignacion, Observaciones)
         VALUES
            (:idEvaluador, :idCandidato, 'pendiente', :prioridad, CURDATE(), CURDATE(), :observaciones)"
    );

    $consulta->execute([
        ':idEvaluador' => $idEvaluador,
        ':idCandidato' => $idCandidato,
        ':prioridad' => $prioridad,
        ':observaciones' => $observaciones,
    ]);

    $idSolicitud = (int) $pdo->lastInsertId();

    if ($idSolicitud <= 0) {
        throw new RuntimeException('La base de datos no devolvio el identificador de la solicitud.');
    }

    $evaluadorNombre = trim(
        (string) $evaluadorFila['nombres'] . ' ' . (string) $evaluadorFila['apellidoPaterno']
    );

    registrarHistorial($pdo, [
        'idSolicitud' => $idSolicitud,
        'idCandidato' => $idCandidato,
        'idCargo' => (int) $candidatoFila['idCargo'],
        'tipoGestion' => $candidatoFila['idUsuario'] === null ? 'externa' : 'interna',
        'accion' => 'Solicitud de evaluación creada',
        'detalle' => 'Cargo: ' . $candidatoFila['cargo']
            . ' · Evaluador: ' . $evaluadorNombre
            . ' · Prioridad: ' . $prioridad . '.',
        'idUsuario' => $idAnalista,
        'estado' => 'pendiente',
    ]);

    $nombreCandidato = trim((string) $candidatoFila['nombres'] . ' ' . (string) $candidatoFila['apellidoPaterno']);

    $correoAgenda = (string) $evaluadorFila['correo'];
    $consultaGoogle = $pdo->prepare(
        'SELECT correoGoogle
           FROM evaluador_google_oauth
          WHERE idUsuario = :idEvaluador
          LIMIT 1'
    );
    $consultaGoogle->execute([':idEvaluador' => (int) $evaluadorFila['idUsuario']]);
    $correoGoogle = trim((string) $consultaGoogle->fetchColumn());
    if ($correoGoogle !== '' && filter_var($correoGoogle, FILTER_VALIDATE_EMAIL)) {
        $correoAgenda = $correoGoogle;
    }

    try {
        $agenda = agendarEvaluacion($nombreCandidato, $correoAgenda);
    } catch (RuntimeException $e) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => $e->getMessage()], 502);
    }

    $pdo->commit();

    try {
        $candidatoNombre = trim(
            (string) $candidatoFila['nombres'] . ' '
            . (string) $candidatoFila['apellidoPaterno'] . ' '
            . (string) $candidatoFila['apellidoMaterno']
        );

        notificarAsignacionEvaluador(
            [
                'correo' => (string) $evaluadorFila['correo'],
                'nombre' => $evaluadorNombre,
            ],
            [
                'idSolicitud' => $idSolicitud,
                'candidato' => $candidatoNombre,
                'cargo' => (string) $candidatoFila['cargo'],
                'familia' => (string) $candidatoFila['familiaCargo'],
                'prioridad' => $prioridad,
                'fecha' => date('d-m-Y'),
                'observaciones' => $observaciones,
            ]
        );
    } catch (Throwable $errorCorreo) {
        // La asignación ya quedó guardada: un fallo de correo no debe deshacerla.
        error_log('No se pudo enviar el correo de asignacion al evaluador: ' . $errorCorreo->getMessage());
    }

    responder([
        'ok' => true,
        'mensaje' => 'Solicitud de evaluacion creada correctamente.',
        'idSolicitud' => $idSolicitud,
        'inicioEvaluacion' => $agenda['inicio'],
    ], 201);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Error al crear solicitud: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible crear la solicitud de evaluacion.'], 500);
} catch (RuntimeException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Error al crear solicitud: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible crear la solicitud de evaluacion.'], 500);
}
