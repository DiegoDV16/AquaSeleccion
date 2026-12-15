import { peticionJson } from './http.js';
import { guardarTokens, limpiarTokens, obtenerAccessToken, obtenerRefreshToken } from './tokenStorage.js';

function normalizarUsuario(usuario) {
  if (!usuario) return usuario;

  return {
    ...usuario,
    id: usuario.id ?? usuario.idUsuario,
    rol_id: usuario.rol_id ?? usuario.rolId,
    nombre: usuario.nombre,
    rol_nombre: usuario.rol_nombre ?? usuario.rolNombre,
  };
}

function normalizarSesion(datos) {
  return {
    ...datos,
    usuario: datos?.usuario ? normalizarUsuario(datos.usuario) : datos?.usuario,
  };
}

function respuestaConTokens(datos, php) {
  guardarTokens(datos);
  return {
    ...php,
    ...datos,
    ok: true,
    usuario: normalizarUsuario(datos.usuario),
    rol: datos.rol,
  };
}

async function iniciarSesionPhp(correo, contrasena) {
  return peticionJson('backend/api/auth/login.php', {
    method: 'POST',
    body: JSON.stringify({ correo, contrasena }),
  });
}

export async function iniciarSesion({ correo, contrasena }) {
  const spring = await peticionJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ correo, contrasena }),
  });

  if (!spring?.ok) {
    limpiarTokens();
    return spring;
  }

  guardarTokens(spring);
  const php = await iniciarSesionPhp(correo, contrasena);

  if (!php?.ok) {
    limpiarTokens();
    return php ?? { ok: false, mensaje: 'No se pudo iniciar la sesion del sistema.' };
  }

  return respuestaConTokens(spring, php);
}

export async function cerrarSesion() {
  const [spring, php] = await Promise.all([
    peticionJson('/api/auth/logout', { method: 'POST' }),
    peticionJson('backend/api/auth/logout.php', { method: 'POST' }),
  ]);
  limpiarTokens();

  return spring?.ok || php?.ok ? { ok: true } : { ok: false, mensaje: 'No se pudo cerrar la sesion.' };
}

export async function sesionActual() {
  if (obtenerAccessToken()) {
    const spring = await peticionJson('/api/auth/session', { method: 'GET' });

    if (spring?.ok && spring.autenticado) {
      return normalizarSesion(spring);
    }

    if (obtenerRefreshToken()) {
      const renovacion = await peticionJson('/api/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: obtenerRefreshToken() }),
      });

      if (renovacion?.ok) {
        guardarTokens(renovacion);
        return normalizarSesion({
          ok: true,
          autenticado: true,
          usuario: renovacion.usuario,
          rol: renovacion.rol,
        });
      }
    }
  }

  const php = await peticionJson('backend/api/auth/session.php', { method: 'GET' });
  return normalizarSesion(php);
}
