import { Navigate, Route, Routes } from 'react-router-dom';

import AppLayout from '../components/layout/AppLayout.jsx';
import RutaProtegida from './RutaProtegida.jsx';
import { PERMISOS_POR_MODULO as PERMISOS } from '../mock/catalogoRoles.js';

import Login from '../pages/auth/Login.jsx';
import Postular from '../pages/public/Postular.jsx';
import Ofertas from '../pages/public/Ofertas.jsx';
import GuiaUso from '../pages/guias/GuiaUso.jsx';

import AdminDashboard from '../pages/admin/AdminDashboard.jsx';
import AdminCandidatos from '../pages/admin/AdminCandidatos.jsx';
import AdminOfertas from '../pages/admin/AdminOfertas.jsx';
import AdminUsuarios from '../pages/admin/AdminUsuarios.jsx';
import AdminHistorial from '../pages/admin/AdminHistorial.jsx';

import AnalistaCandidatos from '../pages/analista/AnalistaCandidatos.jsx';
import AnalistaSolicitudes from '../pages/analista/AnalistaSolicitudes.jsx';
import AnalistaNuevaSolicitud from '../pages/analista/AnalistaNuevaSolicitud.jsx';
import AnalistaSolicitudDetalle from '../pages/analista/AnalistaSolicitudDetalle.jsx';

import EvaluadorMisSolicitudes from '../pages/evaluador/EvaluadorMisSolicitudes.jsx';
import EvaluadorEvaluar from '../pages/evaluador/EvaluadorEvaluar.jsx';
import JefaturaResoluciones from '../pages/jefatura/JefaturaResoluciones.jsx';

import SinPermisos from '../pages/SinPermisos.jsx';
import NotFound from '../pages/NotFound.jsx';

/**
 * AppRouter
 * Tabla de rutas unica del monolito (react-router-dom v6).
 *
 *  - Publicas ....... /, /login, /postular, /sin-permisos, * (404)
 *  - Protegidas ..... cada modulo se monta dentro de AppLayout (Navbar +
 *                     Sidebar + Outlet) y se envuelve en RutaProtegida con
 *                     los roles autorizados para ese modulo.
 */
export default function AppRouter() {
  return (
    <Routes>
      {/* ------------------------------- Publicas ------------------------------- */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/postular" element={<Postular />} />
      <Route path="/ofertas" element={<Ofertas />} />
      <Route path="/sin-permisos" element={<SinPermisos />} />

      {/* --------------------------- Layout del monolito ------------------------- */}
      <Route element={<AppLayout />}>
        {/* Modulo Administrador */}
        <Route
          path="/admin"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ADMINISTRACION}>
              <Navigate to="/admin/dashboard" replace />
            </RutaProtegida>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ADMINISTRACION}>
              <AdminDashboard />
            </RutaProtegida>
          }
        />
        <Route
          path="/admin/candidatos"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ADMINISTRADOR}>
              <AdminCandidatos />
            </RutaProtegida>
          }
        />
        <Route
          path="/admin/ofertas"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ADMINISTRADOR}>
              <AdminOfertas />
            </RutaProtegida>
          }
        />
        <Route
          path="/admin/usuarios"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ADMINISTRACION}>
              <AdminUsuarios />
            </RutaProtegida>
          }
        />
        <Route
          path="/admin/historial"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ADMINISTRACION}>
              <AdminHistorial />
            </RutaProtegida>
          }
        />
        <Route
          path="/admin/guia"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ADMINISTRADOR}>
              <GuiaUso
                guia="administrador"
                modulo="Administrador"
                archivo="Guia_uso_Administrador.docx"
                descripcion="Aprende a configurar ofertas, usuarios y candidatos, y a supervisar el flujo completo."
                secciones={['Acceso y seguridad', 'Panel general', 'Gestión de ofertas', 'Candidatos y postulaciones internas', 'Usuarios y roles', 'Historial y auditoría', 'Estados, seguridad y preguntas frecuentes']}
              />
            </RutaProtegida>
          }
        />

        {/* Modulo Analista de Reclutamiento */}
        <Route
          path="/analista"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ANALISTA}>
              <Navigate to="/analista/solicitudes" replace />
            </RutaProtegida>
          }
        />
        <Route
          path="/analista/candidatos"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ANALISTA}>
              <AnalistaCandidatos />
            </RutaProtegida>
          }
        />
        <Route
          path="/analista/solicitudes"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ANALISTA}>
              <AnalistaSolicitudes />
            </RutaProtegida>
          }
        />
        <Route
          path="/analista/nueva-solicitud"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ANALISTA}>
              <AnalistaNuevaSolicitud />
            </RutaProtegida>
          }
        />
        <Route
          path="/analista/guia"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ANALISTA}>
              <GuiaUso
                guia="analista"
                modulo="Analista"
                archivo="Guia_uso_Analista.docx"
                descripcion="Revisa cómo gestionar candidatos, crear solicitudes y acompañar la evaluación."
                secciones={['Acceso y bandeja de solicitudes', 'Candidatos y postulaciones', 'Crear y asignar una solicitud', 'Detalle, seguimiento y revisión', 'Estados, seguridad y preguntas frecuentes']}
              />
            </RutaProtegida>
          }
        />
        <Route
          path="/analista/solicitudes/:id"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.ANALISTA}>
              <AnalistaSolicitudDetalle />
            </RutaProtegida>
          }
        />

        {/* Modulo Profesional Evaluador */}
        <Route
          path="/evaluador"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.EVALUADOR}>
              <Navigate to="/evaluador/mis-solicitudes" replace />
            </RutaProtegida>
          }
        />
        <Route
          path="/evaluador/mis-solicitudes"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.EVALUADOR}>
              <EvaluadorMisSolicitudes />
            </RutaProtegida>
          }
        />
        <Route
          path="/evaluador/evaluar/:id"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.EVALUADOR}>
              <EvaluadorEvaluar />
            </RutaProtegida>
          }
        />
        <Route
          path="/evaluador/guia"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.EVALUADOR}>
              <GuiaUso
                guia="evaluador"
                modulo="Evaluador"
                archivo="Guia_uso_Evaluador.docx"
                descripcion="Consulta el flujo de entrevista, transcripción, evaluación y envío a Jefatura."
                secciones={['Acceso y mis solicitudes', 'Google Meet y Calendar', 'Entrevista, consentimiento y transcripción', 'Evaluación psicolaboral', 'Guardar, finalizar y enviar a Jefatura', 'Estados, seguridad y preguntas frecuentes']}
              />
            </RutaProtegida>
          }
        />

        <Route
          path="/jefatura/resoluciones"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.JEFATURA}>
              <JefaturaResoluciones />
            </RutaProtegida>
          }
        />
        <Route
          path="/jefatura/guia"
          element={
            <RutaProtegida rolesPermitidos={PERMISOS.JEFATURA}>
              <GuiaUso
                guia="jefatura"
                modulo="Jefatura"
                archivo="Guia_uso_Jefatura.docx"
                descripcion="Revisa cómo analizar evidencia y registrar la decisión final de cada postulante."
                secciones={['Acceso y postulantes pendientes', 'Revisar el detalle de una evaluación', 'Decidir la selección final', 'Seguimiento, usuarios e historial', 'Estados, seguridad y preguntas frecuentes']}
              />
            </RutaProtegida>
          }
        />
      </Route>

      {/* --------------------------------- 404 ---------------------------------- */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}