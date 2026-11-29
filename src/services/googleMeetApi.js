import { peticionFormulario } from './http.js';

export function obtenerEstadoGoogle() {
  return peticionFormulario('backend/api/integraciones/google/estado.php');
}

export function iniciarConexionGoogle(idSolicitud) {
  return peticionFormulario('backend/api/integraciones/google/iniciar.php', { idSolicitud });
}

export function enviarInvitacionMeet(datos) {
  return peticionFormulario('backend/api/integraciones/google/enviar_invitacion.php', datos);
}
