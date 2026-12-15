import { peticionJson } from './http.js';

function normalizarUsuario(usuario) {
  return {
    ...usuario,
    id: usuario.id ?? usuario.idUsuario,
    rol_id: usuario.rol_id ?? usuario.rolId,
    rol_nombre: usuario.rol_nombre ?? usuario.rolNombre,
  };
}

export async function listarUsuarios() {
  const respuesta = await peticionJson('/api/usuarios', { method: 'GET' });
  return {
    ...respuesta,
    usuarios: Array.isArray(respuesta?.usuarios)
      ? respuesta.usuarios.map(normalizarUsuario)
      : respuesta?.usuarios,
  };
}

export function crearUsuario(datos) {
  return peticionJson('/api/usuarios', {
    method: 'POST',
    body: JSON.stringify({
      idRol: Number(datos.idRol),
      nombres: datos.nombres,
      apellidoPaterno: datos.apellidoPaterno,
      apellidoMaterno: datos.apellidoMaterno,
      correo: datos.correo,
      contrasena: datos.contrasena,
      estado: Boolean(Number(datos.estado)),
    }),
  });
}

export function actualizarUsuario(datos) {
  return peticionJson(`/api/usuarios/${datos.idUsuario}`, {
    method: 'PUT',
    body: JSON.stringify({
      idRol: Number(datos.idRol),
      nombres: datos.nombres,
      apellidoPaterno: datos.apellidoPaterno,
      apellidoMaterno: datos.apellidoMaterno,
      correo: datos.correo,
      contrasena: datos.contrasena,
      estado: Boolean(Number(datos.estado)),
    }),
  });
}

export function eliminarUsuario(datos) {
  return peticionJson(`/api/usuarios/${datos.idUsuario}`, { method: 'DELETE' });
}
