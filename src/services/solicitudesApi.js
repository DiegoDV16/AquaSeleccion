/**
 * solicitudesApi.js
 * Endpoints de solicitudes de evaluacion y del modulo Evaluador
 * (backend/api/solicitudes/*.php y backend/api/evaluaciones/*.php).
 */

import { peticionFormulario } from './http.js';

/** POST listar.php -> solicitudes con candidato, evaluador y evaluacion. */
export function listarSolicitudes(filtros = {}) {
  return peticionFormulario('backend/api/solicitudes/listar.php', filtros);
}

/** POST crear.php -> crea la solicitud y asigna el evaluador responsable. */
export function crearSolicitud(datos) {
  return peticionFormulario('backend/api/solicitudes/crear.php', datos);
}

/** POST actualizar.php -> actualiza la asignación de una solicitud pendiente. */
export function actualizarSolicitud(datos) {
  return peticionFormulario('backend/api/solicitudes/actualizar.php', datos);
}

/** POST eliminar.php -> elimina solicitudes no enviadas por el Evaluador. */
export function eliminarSolicitud(idSolicitud) {
  return peticionFormulario('backend/api/solicitudes/eliminar.php', { idSolicitud });
}

/** POST candidatos_disponibles.php -> candidatos sin solicitud activa para el Analista. */
export function listarCandidatosDisponibles() {
  return peticionFormulario('backend/api/solicitudes/candidatos_disponibles.php');
}

/** POST detalle.php -> una solicitud con su candidato y evaluacion. */
export function obtenerSolicitud(idSolicitud) {
  return peticionFormulario('backend/api/solicitudes/detalle.php', { idSolicitud });
}

/** POST evaluadores.php -> usuarios activos con rol Evaluador. */
export function listarEvaluadores() {
  return peticionFormulario('backend/api/solicitudes/evaluadores.php');
}

/** POST contadores.php -> totales reales para el menu lateral. */
export function contarSolicitudes() {
  return peticionFormulario('backend/api/solicitudes/contadores.php');
}

/** POST evaluaciones/listar.php -> solicitudes asignadas al evaluador en sesion. */
export function listarMisSolicitudes() {
  return peticionFormulario('backend/api/evaluaciones/listar.php');
}

/** POST evaluaciones/detalle.php -> una solicitud asignada al evaluador en sesion. */
export function obtenerMiSolicitud(idSolicitud) {
  return peticionFormulario('backend/api/evaluaciones/detalle.php', { idSolicitud });
}

/** POST evaluaciones/guardar.php -> borrador o finalizacion de una evaluacion. */
export function guardarEvaluacion(datos) {
  return peticionFormulario('backend/api/evaluaciones/guardar.php', datos);
}

/** Compatibilidad: envía a Jefatura solicitudes antiguas aprobadas por el Analista. */
export function enviarSolicitudAJefatura(idSolicitud) {
  return peticionFormulario('backend/api/evaluaciones/enviar_jefatura.php', { idSolicitud });
}

/** POST listar.php -> solicitudes pendientes de decisión de Jefatura. */
export function listarSolicitudesJefatura() {
  return peticionFormulario('backend/api/jefatura/listar.php');
}

/** POST decidir.php -> registra la seleccion final de Jefatura. */
export function decidirSolicitudJefatura(datos) {
  return peticionFormulario('backend/api/jefatura/decidir.php', datos);
}

/** POST resumen.php -> genera el resumen ejecutivo de Jefatura. */
export function generarResumenJefatura(idSolicitud) {
  return peticionFormulario('backend/api/jefatura/resumen.php', { idSolicitud });
}

/** POST revisar_analista.php -> guarda la revision de la entrevista y su estado. */
export function revisarSolicitudAnalista(datos) {
  return peticionFormulario('backend/api/solicitudes/revisar_analista.php', datos);
}
