const ACCESS_KEY = 'aquaseleccion_jwt_access';
const REFRESH_KEY = 'aquaseleccion_jwt_refresh';

export function guardarTokens({ accessToken, refreshToken }) {
  try {
    if (accessToken) window.sessionStorage.setItem(ACCESS_KEY, accessToken);
    if (refreshToken) window.sessionStorage.setItem(REFRESH_KEY, refreshToken);
  } catch {
    // sessionStorage puede no estar disponible.
  }
}

export function obtenerAccessToken() {
  try {
    return window.sessionStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
}

export function obtenerRefreshToken() {
  try {
    return window.sessionStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export function limpiarTokens() {
  try {
    window.sessionStorage.removeItem(ACCESS_KEY);
    window.sessionStorage.removeItem(REFRESH_KEY);
  } catch {
    // Nada que limpiar.
  }
}
