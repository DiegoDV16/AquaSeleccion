import { peticionJson } from './http.js';

export async function buscarTrabajadores(q = '') {
  const respuesta = await peticionJson(
    `/api/trabajadores?q=${encodeURIComponent(q)}`,
    { method: 'GET' },
  );

  return {
    ...respuesta,
    trabajadores: Array.isArray(respuesta?.trabajadores)
      ? respuesta.trabajadores.map((trabajador) => ({
          ...trabajador,
          idTrabajador: trabajador.idTrabajador ?? trabajador.id,
        }))
      : respuesta?.trabajadores,
  };
}
