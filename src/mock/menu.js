/**
 * menu.js
 * Configuracion de navegacion por rol consumida por el Sidebar.
 * El `inicio` de cada bloque se usa como ruta raiz del modulo protegido
 * (ver routes/AppRouter.jsx). Los iconos son nombres de Bootstrap Icons y se
 * renderizan como <i className="bi bi-{icono}" />.
 */

import { CLAVE_ROLES } from './catalogoRoles.js';
import { SOLICITUDES } from './solicitudes.js';

export const MENU_POR_ROL = {
  [CLAVE_ROLES.ADMINISTRADOR]: [
    {
      titulo: 'Administracion',
      items: [
        { to: '/admin/dashboard', label: 'Dashboard', icono: 'speedometer2' },
        { to: '/admin/ofertas', label: 'Ofertas laborales', icono: 'briefcase' },
        { to: '/admin/candidatos', label: 'Candidatos', icono: 'person-vcard' },
        { to: '/admin/usuarios', label: 'Usuarios del sistema', icono: 'people' },
        { to: '/admin/historial', label: 'Historial de solicitudes', icono: 'clock-history' },
        { to: '/admin/guia', label: 'Guía de uso', icono: 'journal-text' },
      ],
    },
  ],
  [CLAVE_ROLES.ANALISTA]: [
    {
      titulo: 'Reclutamiento',
      items: [
        { to: '/analista/candidatos', label: 'Candidatos', icono: 'person-vcard' },
        { to: '/analista/solicitudes', label: 'Solicitudes', icono: 'file-earmark-text' },
        { to: '/analista/nueva-solicitud', label: 'Nueva solicitud', icono: 'file-earmark-plus' },
        { to: '/analista/guia', label: 'Guía de uso', icono: 'journal-text' },
      ],
    },
  ],
  [CLAVE_ROLES.EVALUADOR]: [
    {
      titulo: 'Evaluacion',
      items: [
        { to: '/evaluador/mis-solicitudes', label: 'Mis solicitudes', icono: 'inbox' },
        { to: '/evaluador/guia', label: 'Guía de uso', icono: 'journal-text' },
      ],
    },
  ],
  [CLAVE_ROLES.JEFATURA]: [
    {
      titulo: 'Supervision',
      items: [
        { to: '/jefatura/resoluciones', label: 'Postulantes', icono: 'person-lines-fill' },
        { to: '/admin/usuarios', label: 'Usuarios', icono: 'people' },
        { to: '/admin/historial', label: 'Historial y auditoria', icono: 'clock-history' },
        { to: '/jefatura/guia', label: 'Guía de uso', icono: 'journal-text' },
      ],
    },
  ],
};

/**
 * Contadores del menu: solicitudes pendientes que el usuario puede atender.
 * El modulo Administrador no muestra contador global; el del Analista cuenta
 * los pendientes del proceso y el del Evaluador solo los suyos, por eso recibe
 * el id del usuario autenticado y no un usuario fijo de demostracion.
 */
export function contadoresMenu(idUsuario) {
  return {
    [`${CLAVE_ROLES.ANALISTA}/analista/solicitudes`]: SOLICITUDES.filter(
      (solicitud) => ['pendiente', 'pendiente_analista'].includes(solicitud.estado),
    ).length,
    [`${CLAVE_ROLES.EVALUADOR}/evaluador/mis-solicitudes`]: idUsuario
      ? SOLICITUDES.filter(
          (solicitud) => solicitud.evaluador_id === Number(idUsuario)
            && ['pendiente', 'en_proceso', 'devuelta_evaluador', 'aprobada_evaluador'].includes(solicitud.estado),
        ).length
      : 0,
  };
}