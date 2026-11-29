<?php

/**
 * Lista los postulantes disponibles para que el Analista cree y asigne una
 * nueva solicitud de evaluacion.
 */

declare(strict_types=1);

require_once __DIR__ . '/../../config/conexion.php';
require_once __DIR__ . '/../../helpers/autorizacion.php';

requerirPost();
requerirRoles(['analista']);

try {
    $pdo = obtenerConexion();
    $sql = "SELECT c.idCandidato AS id,
                   c.idUsuario AS idUsuarioCandidato,
                   TRIM(CONCAT_WS(' ', c.nombres, c.apellidoPaterno, c.apellidoMaterno)) AS nombreCompleto,
                   c.correo,
                   c.fechaSolicitud AS fechaPostulacion,
                   ca.cargo,
                   fc.familiaCargo
              FROM candidato c
              INNER JOIN cargo ca ON ca.idCargo = c.idCargo
              INNER JOIN familiacargo fc ON fc.idFamiliaCargo = ca.idFamiliaCargo
             WHERE NOT EXISTS (
                 SELECT 1
                   FROM solicitudevaluacion s
                  WHERE s.idCandidato = c.idCandidato
                    AND s.estadoSolicitudEvaluacion IN (
                        'pendiente', 'en_proceso', 'devuelta_evaluador', 'pendiente_analista', 'aprobada_evaluador', 'pendiente_jefatura'
                    )
             )
             ORDER BY c.fechaSolicitud DESC, c.idCandidato DESC";
    $candidatos = $pdo->query($sql)->fetchAll();

    $candidatos = array_map(static function (array $fila): array {
        return [
            'id' => (int) $fila['id'],
            'nombreCompleto' => (string) $fila['nombreCompleto'],
            'correo' => (string) $fila['correo'],
            'cargo' => (string) $fila['cargo'],
            'familiaCargo' => (string) $fila['familiaCargo'],
            'tipoPostulacion' => $fila['idUsuarioCandidato'] === null ? 'externa' : 'interna',
            'fechaPostulacion' => (string) $fila['fechaPostulacion'],
        ];
    }, $candidatos);

    responder(['ok' => true, 'candidatos' => $candidatos]);
} catch (PDOException $e) {
    error_log('Error al listar postulantes disponibles para Analista: ' . $e->getMessage());
    responder(['ok' => false, 'mensaje' => 'No fue posible obtener los postulantes disponibles.'], 500);
}
