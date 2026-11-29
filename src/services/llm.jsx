/**
 * llm.jsx
 * Cliente de las funciones de IA para entrevistas. Las claves del proveedor
 * permanecen en el backend; este modulo solo envia formularios a PHP.
 */

import { peticionFormulario } from './http.js';

/** Transcribe audio consentido a segmentos con etiquetas de hablante. */
export function transcribirEntrevista(datos) {
  return peticionFormulario('backend/api/evaluaciones/transcribir_entrevista.php', datos);
}

/** Devuelve transcripcion y resultado de IA visibles para el rol autenticado. */
export function obtenerEntrevista(idSolicitud) {
  return peticionFormulario('backend/api/evaluaciones/entrevista.php', { idSolicitud });
}

/** Analiza CV, criterios laborales y transcripcion para apoyo del Analista. */
export function analizarEntrevista(datos) {
  return peticionFormulario('backend/api/evaluaciones/analizar_entrevista.php', datos);
}