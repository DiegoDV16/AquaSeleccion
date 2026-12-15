import { peticionFormulario } from './http.js';

export function buscarTrabajadores(q = '') {
  return peticionFormulario('backend/api/trabajadores/buscar.php', { q });
}
