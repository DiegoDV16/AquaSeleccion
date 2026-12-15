import { peticionFormulario, peticionJson } from './http.js';

export function listarOfertasPublicas(filtros = {}) {
  const parametros = new URLSearchParams();

  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
      parametros.set(clave, String(valor));
    }
  });

  const consulta = parametros.toString();
  return peticionJson(`backend/api/ofertas/publicas.php${consulta ? `?${consulta}` : ''}`);
}

export function obtenerOfertaPublica(id) {
  return peticionJson(`backend/api/ofertas/publicas.php?id=${encodeURIComponent(id)}`);
}

export function listarOfertasAdmin() {
  return peticionJson('backend/api/ofertas/listar.php');
}

export function crearOferta(datos) {
  return peticionFormulario('backend/api/ofertas/crear.php', datos);
}

export function actualizarOferta(datos) {
  return peticionFormulario('backend/api/ofertas/actualizar.php', datos);
}

export function cambiarEstadoOferta(datos) {
  return peticionFormulario('backend/api/ofertas/estado.php', datos);
}
