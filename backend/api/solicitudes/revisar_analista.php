<?php

/**
 * Registra el visto bueno, devolucion o rechazo de una entrevista por Analista.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';
require_once __DIR__ . '/../../helpers/historial.php';

requerirPost();
$sesion = requerirRoles(['analista']);
$idAnalista = (int) ($sesion['id'] ?? 0);
$idSolicitud = filter_var($_POST['idSolicitud'] ?? null, FILTER_VALIDATE_INT);
$accion = trim((string) ($_POST['accion'] ?? ''));
$observaciones = trim((string) ($_POST['observaciones'] ?? ''));
$preguntasEntrada = $_POST['preguntasConfirmadas'] ?? '[]';
$acciones = ['aprobar', 'devolver', 'rechazar'];
$idsPermitidos = ['experiencia', 'descripcion', 'fortalezas', 'debilidades', 'companeros', 'crisis', 'diferencia'];
$preguntasRecibidas = is_string($preguntasEntrada) ? json_decode($preguntasEntrada, true) : null;

if ($idAnalista < 1 || $idSolicitud === false || $idSolicitud < 1 || !in_array($accion, $acciones, true)) {
    responder(['ok' => false, 'mensaje' => 'Los datos de revision no son validos.'], 400);
}
if (!is_array($preguntasRecibidas) || count($preguntasRecibidas) > 7) {
    responder(['ok' => false, 'mensaje' => 'La lista de preguntas confirmadas no es valida.'], 400);
}
if (mb_strlen($observaciones, 'UTF-8') < 20 || mb_strlen($observaciones, 'UTF-8') > 1000) {
    responder(['ok' => false, 'mensaje' => 'Escribe al menos 20 caracteres de observaciones para registrar la revision.'], 400);
}

$preguntasConfirmadas = [];
foreach ($preguntasRecibidas as $idPregunta) {
    if (!is_string($idPregunta) || !in_array($idPregunta, $idsPermitidos, true)) {
        responder(['ok' => false, 'mensaje' => 'La lista contiene una pregunta desconocida.'], 400);
    }
    if (!in_array($idPregunta, $preguntasConfirmadas, true)) {
        $preguntasConfirmadas[] = $idPregunta;
    }
}
if ($accion === 'aprobar' && count($preguntasConfirmadas) < 5) {
    responder(['ok' => false, 'mensaje' => 'Para aprobar, confirma evidencia de al menos 5 de las 7 preguntas.'], 400);
}

$estadoPorAccion = [
    'aprobar' => 'aprobada_evaluador',
    'devolver' => 'devuelta_evaluador',
    'rechazar' => 'rechazada_analista',
];
$decisionPorAccion = [
    'aprobar' => 'aprobada',
    'devolver' => 'devuelta',
    'rechazar' => 'rechazada',
];

try {
    $pdo = obtenerConexion();
    $pdo->beginTransaction();
    $consulta = $pdo->prepare(
        'SELECT s.idCandidato,
                s.estadoSolicitudEvaluacion,
                c.idCargo,
                c.idUsuario AS idUsuarioCandidato,
                e.transcripcion,
                e.consentimiento,
                e.analisisJson
           FROM solicitudevaluacion s
           INNER JOIN candidato c ON c.idCandidato = s.idCandidato
           LEFT JOIN entrevista_solicitud e ON e.idSolicitudEvaluacion = s.idSolicitudEvaluacion
          WHERE s.idSolicitudEvaluacion = :idSolicitud
          FOR UPDATE'
    );
    $consulta->execute([':idSolicitud' => $idSolicitud]);
    $fila = $consulta->fetch();
    if (!$fila || $fila['estadoSolicitudEvaluacion'] !== 'pendiente_analista') {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'La solicitud no esta pendiente de revision del Analista.'], 409);
    }
    if (
        $accion === 'aprobar'
        && (
            (int) ($fila['consentimiento'] ?? 0) !== 1
            || mb_strlen(trim((string) ($fila['transcripcion'] ?? '')), 'UTF-8') < 30
            || trim((string) ($fila['analisisJson'] ?? '')) === ''
        )
    ) {
        $pdo->rollBack();
        responder(['ok' => false, 'mensaje' => 'Se requiere transcripcion consentida y analisis de IA antes de aprobar.'], 409);
    }

    $guardar = $pdo->prepare(
        'INSERT INTO revision_analista
            (idSolicitudEvaluacion, idUsuario, decision, preguntasConfirmadas, observaciones)
         VALUES
            (:idSolicitud, :idUsuario, :decision, :preguntas, :observaciones)
         ON DUPLICATE KEY UPDATE
            idUsuario = VALUES(idUsuario),
            decision = VALUES(decision),
            preguntasConfirmadas = VALUES(preguntasConfirmadas),
            observaciones = VALUES(observaciones)'
    );
    $guardar->execute([
        ':idSolicitud' => $idSolicitud,
        ':idUsuario' => $idAnalista,
        ':decision' => $decisionPorAccion[$accion],
        ':preguntas' => json_encode($preguntasConfirmadas, JSON_UNESCAPED_UNICODE),
        ':observaciones' => $observaciones,
    ]);

    $actualizar = $pdo->prepare(
        'UPDATE solicitudevaluacion
            SET estadoSolicitudEvaluacion = :estado
          WHERE idSolicitudEvaluacion = :idSolicitud'
    );
    $actualizar->execute([
        ':estado' => $estadoPorAccion[$accion],
        ':idSolicitud' => $idSolicitud,
    ]);

    $etiquetas = [
        'aprobar' => 'Analista aprobo la evaluacion para envio a Jefatura',
        'devolver' => 'Analista devolvio solicitud al Evaluador',
        'rechazar' => 'Analista rechazo continuidad',
    ];
    registrarHistorial($pdo, [
        'idSolicitud' => (int) $idSolicitud,
        'idCandidato' => (int) $fila['idCandidato'],
        'idCargo' => (int) $fila['idCargo'],
        'tipoGestion' => $fila['idUsuarioCandidato'] === null ? 'externa' : 'interna',
        'accion' => $etiquetas[$accion],
        'detalle' => $observaciones,
        'idUsuario' => $idAnalista,
        'estado' => $estadoPorAccion[$accion],
    ]);

    $pdo->commit();
    responder(['ok' => true, 'estado' => $estadoPorAccion[$accion]]);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Error al registrar revision del Analista: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible registrar la revision.'], 500);
}
