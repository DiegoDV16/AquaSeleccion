import { peticionJson } from './http.js';

export function listarFamiliasCargos() {
  return peticionJson('/api/catalogos/familias', { method: 'GET' });
}
