import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import PageHeader from '../../components/ui/PageHeader.jsx';
import BotonGuiaUso from '../../components/ui/BotonGuiaUso.jsx';
import ConfirmacionModal from '../../components/ui/ConfirmacionModal.jsx';
import EstadoBadge from '../../components/ui/EstadoBadge.jsx';
import ResultadoBadge from '../../components/ui/ResultadoBadge.jsx';
import TipoPostulacionBadge from '../../components/ui/TipoPostulacionBadge.jsx';
import VisorCvModal from '../../components/ui/VisorCvModal.jsx';
import { formatearFecha } from '../../mock/solicitudes.js';
import { eliminarSolicitud as eliminarSolicitudApi, listarSolicitudes } from '../../services/solicitudesApi.js';
import { filtrarSolicitudes } from './filtros.js';

const PRIORIDAD = {
  alta: { nombre: 'Alta', clase: 'badge-estado-noapto' },
  normal: { nombre: 'Normal', clase: 'badge-estado-inactivo' },
  baja: { nombre: 'Baja', clase: 'badge-estado-inactivo' },
};

const FILTROS_INICIALES = {
  estado: 'todas',
  texto: '',
  idCargo: 'todos',
  idEvaluador: 'todos',
  fechaDesde: '',
};

const POR_PAGINA = 5;

/**
 * AnalistaSolicitudes
 * Listado de solicitudes registradas en MySQL con filtros por estado, texto,
 * cargo, evaluador y fecha. Permite eliminar solicitudes duplicadas aun no
 * enviadas por el Evaluador.
 */
export default function AnalistaSolicitudes() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [advertencia, setAdvertencia] = useState('');
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [filtrosEstadoAbiertos, setFiltrosEstadoAbiertos] = useState(false);
  const filtrosEstadoRef = useRef(null);
  const [candidatoCv, setCandidatoCv] = useState(null);
  const [solicitudAEliminar, setSolicitudAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [pagina, setPagina] = useState(1);

  const cargarSolicitudes = useCallback(async () => {
    setCargando(true);
    setError('');
    setMensaje('');
    setAdvertencia('');

    const datos = await listarSolicitudes();

    if (!datos?.ok) {
      setError(datos?.mensaje ?? 'No se pudieron cargar las solicitudes.');
      setSolicitudes([]);
    } else {
      setSolicitudes(datos.solicitudes ?? []);
    }

    setCargando(false);
  }, []);

  useEffect(() => {
    cargarSolicitudes();
  }, [cargarSolicitudes]);

  useEffect(() => {
    if (!filtrosEstadoAbiertos) return undefined;

    function cerrarAlClickFuera(evento) {
      if (filtrosEstadoRef.current && !filtrosEstadoRef.current.contains(evento.target)) {
        setFiltrosEstadoAbiertos(false);
      }
    }

    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') setFiltrosEstadoAbiertos(false);
    }

    document.addEventListener('mousedown', cerrarAlClickFuera);
    document.addEventListener('keydown', cerrarConEscape);
    return () => {
      document.removeEventListener('mousedown', cerrarAlClickFuera);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [filtrosEstadoAbiertos]);

  const cargos = useMemo(() => {
    const mapa = new Map();

    solicitudes.forEach((solicitud) => {
      if (solicitud.candidato) {
        mapa.set(solicitud.candidato.idCargo, solicitud.candidato.cargo);
      }
    });

    return [...mapa.entries()]
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [solicitudes]);

  const evaluadores = useMemo(() => {
    const mapa = new Map();

    solicitudes.forEach((solicitud) => {
      if (solicitud.evaluador) {
        mapa.set(solicitud.evaluador.id, solicitud.evaluador.nombre);
      }
    });

    return [...mapa.entries()]
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [solicitudes]);

  const resumen = useMemo(
    () => [
      { clave: 'todas', nombre: 'Todas' },
      { clave: 'pendientes', nombre: 'Pendientes' },
      { clave: 'finalizadas', nombre: 'Finalizadas' },
    ].map((estado) => ({
      ...estado,
      total: filtrarSolicitudes(solicitudes, { estado: estado.clave }).length,
    })),
    [solicitudes],
  );

  const visibles = useMemo(() => filtrarSolicitudes(solicitudes, filtros), [solicitudes, filtros]);
  const totalPaginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const solicitudesPagina = visibles.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);
  const inicioPaginas = Math.max(1, Math.min(paginaActual - 2, totalPaginas - 4));
  const paginasVisibles = Array.from({ length: Math.min(5, totalPaginas) }, (_, indice) => inicioPaginas + indice);

  useEffect(() => {
    setPagina(1);
  }, [filtros]);

  useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);

  function actualizarFiltro(campo, valor) {
    setFiltros((actual) => ({ ...actual, [campo]: valor }));
  }

  async function confirmarEliminacion() {
    if (!solicitudAEliminar || eliminando) return;

    setEliminando(true);
    setErrorAccion('');
    setMensaje('');
    setAdvertencia('');
    const respuesta = await eliminarSolicitudApi(solicitudAEliminar.id);
    setEliminando(false);

    if (!respuesta?.ok) {
      setErrorAccion(respuesta?.mensaje ?? 'No se pudo eliminar la solicitud.');
      setSolicitudAEliminar(null);
      return;
    }

    const codigoEliminado = `SOL-${String(solicitudAEliminar.id).padStart(4, '0')}`;
    setSolicitudes((actuales) => actuales.filter((item) => String(item.id) !== String(solicitudAEliminar.id)));
    setMensaje(`${codigoEliminado} fue eliminada. El historial de auditoría se conserva.`);
    setAdvertencia(respuesta.advertencia ?? '');
    setSolicitudAEliminar(null);
  }

  const pendientes = solicitudes.filter((solicitud) => ['pendiente', 'pendiente_analista'].includes(solicitud.estado)).length;
  const enProceso = solicitudes.filter((solicitud) => ['en_proceso', 'devuelta_evaluador', 'aprobada_evaluador'].includes(solicitud.estado)).length;

  return (
    <>
      <PageHeader
        etiqueta="Modulo Analista"
        titulo="Solicitudes de evaluacion"
        descripcion={`${solicitudes.length} solicitudes registradas · ${visibles.length} visibles (${pendientes} pendientes y ${enProceso} en proceso)`}
        acciones={
          <>
            <BotonGuiaUso guia="analista" />
            <Link to="/analista/nueva-solicitud" className="btn btn-aqua btn-sm">
              <i className="bi bi-file-earmark-plus me-1" aria-hidden="true" />
              Nueva solicitud
            </Link>
          </>
        }
      />

      {errorAccion && <div className="alert alert-danger" role="alert">{errorAccion}</div>}
      {mensaje && <div className="alert alert-success" role="status">{mensaje}</div>}
      {advertencia && <div className="alert alert-warning" role="alert">{advertencia}</div>}

      <div className="aqua-card">
        <div className="card-header">
          <div className="d-flex justify-content-end mb-3">
            <div className="dropdown position-relative" ref={filtrosEstadoRef}>
              <button
                type="button"
                className="btn btn-aqua btn-sm"
                aria-expanded={filtrosEstadoAbiertos}
                aria-controls="filtros-estado-menu"
                aria-haspopup="true"
                onClick={() => setFiltrosEstadoAbiertos((abiertos) => !abiertos)}
              >
                <i className="bi bi-funnel me-1" aria-hidden="true" />
                Filtros
              </button>
              {filtrosEstadoAbiertos && (
                <div
                  id="filtros-estado-menu"
                  className="dropdown-menu dropdown-menu-end show aqua-filtros-menu"
                  role="group"
                  aria-label="Filtrar solicitudes por estado"
                >
                  {resumen.map((estado) => (
                    <button
                      key={estado.clave}
                      type="button"
                      className={`dropdown-item d-flex justify-content-between align-items-center aqua-filtros-option ${filtros.estado === estado.clave ? 'is-active' : ''}`}
                      aria-pressed={filtros.estado === estado.clave}
                      onClick={() => {
                        actualizarFiltro('estado', estado.clave);
                        setFiltrosEstadoAbiertos(false);
                      }}
                    >
                      <span>{estado.nombre}</span>
                      <span className="badge text-bg-light">{estado.total}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="row g-2">
            <div className="col-lg-4">
              <label className="visually-hidden" htmlFor="busqueda-solicitudes">
                Buscar solicitudes
              </label>
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-white" aria-hidden="true">
                  <i className="bi bi-search" />
                </span>
                <input
                  type="search"
                  className="form-control"
                  id="busqueda-solicitudes"
                  placeholder="Buscar por ID, candidato o correo"
                  value={filtros.texto}
                  onChange={(evento) => actualizarFiltro('texto', evento.target.value)}
                />
              </div>
            </div>

            <div className="col-sm-6 col-lg-3">
              <label className="visually-hidden" htmlFor="filtro-cargo">
                Filtrar por cargo
              </label>
              <select
                className="form-select form-select-sm"
                id="filtro-cargo"
                value={filtros.idCargo}
                onChange={(evento) => actualizarFiltro('idCargo', evento.target.value)}
              >
                <option value="todos">Todos los cargos</option>
                {cargos.map((cargo) => (
                  <option key={cargo.id} value={cargo.id}>
                    {cargo.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-sm-6 col-lg-3">
              <label className="visually-hidden" htmlFor="filtro-evaluador">
                Filtrar por evaluador
              </label>
              <select
                className="form-select form-select-sm"
                id="filtro-evaluador"
                value={filtros.idEvaluador}
                onChange={(evento) => actualizarFiltro('idEvaluador', evento.target.value)}
              >
                <option value="todos">Todos los evaluadores</option>
                {evaluadores.map((evaluador) => (
                  <option key={evaluador.id} value={evaluador.id}>
                    {evaluador.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-sm-6 col-lg-2">
              <label className="visually-hidden" htmlFor="filtro-fecha">
                Filtrar desde la fecha
              </label>
              <input
                type="date"
                className="form-control form-control-sm"
                id="filtro-fecha"
                value={filtros.fechaDesde}
                onChange={(evento) => actualizarFiltro('fechaDesde', evento.target.value)}
                title="Solicitudes desde esta fecha"
              />
            </div>

            <div className="col-12 d-flex justify-content-between align-items-center text-muted-aqua">
              <small>{visibles.length} resultados</small>
              <button
                type="button"
                className="btn btn-link btn-sm text-decoration-none p-0"
                onClick={() => setFiltros(FILTROS_INICIALES)}
              >
                Limpiar filtros
              </button>
            </div>
          </div>
        </div>

        {cargando ? (
          <div className="card-body text-center py-5 text-muted-aqua">
            <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
            <p className="mb-0 small">Cargando solicitudes...</p>
          </div>
        ) : error ? (
          <div className="card-body">
            <div
              className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-0"
              role="alert"
            >
              <span>
                <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
                {error}
              </span>
              <button type="button" className="btn btn-soft btn-sm" onClick={cargarSolicitudes}>
                Reintentar
              </button>
            </div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table aqua-table mb-0">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Candidato</th>
                  <th scope="col">Origen</th>
                  <th scope="col">Cargo</th>
                  <th scope="col">Evaluador</th>
                  <th scope="col">Prioridad</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Resultado</th>
                  <th scope="col" className="text-end">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {solicitudesPagina.map((solicitud) => {
                  const candidato = solicitud.candidato ?? {};
                  const prioridad = PRIORIDAD[solicitud.prioridad] ?? PRIORIDAD.normal;

                  return (
                    <tr key={solicitud.id}>
                      <td className="fw-semibold text-nowrap">
                        SOL-{String(solicitud.id).padStart(4, '0')}
                      </td>
                      <td>
                        <span className="fw-semibold">{candidato.nombreCompleto}</span>
                        <span className="d-block text-muted-aqua" style={{ fontSize: '0.78rem' }}>
                          Creada el {formatearFecha(solicitud.fechaSolicitud)}
                        </span>
                      </td>
                      <td>
                        <TipoPostulacionBadge tipo={candidato.tipoPostulacion} />
                      </td>
                      <td className="text-muted-aqua">
                        <span className="d-block">{candidato.cargo}</span>
                        <span className="d-block" style={{ fontSize: '0.76rem' }}>
                          {candidato.familiaCargo}
                        </span>
                      </td>
                      <td className="text-muted-aqua">{solicitud.evaluador?.nombre ?? 'Sin asignar'}</td>
                      <td>
                        <span className={`badge badge-estado ${prioridad.clase}`}>{prioridad.nombre}</span>
                      </td>
                      <td>
                        <EstadoBadge estado={solicitud.estado} />
                      </td>
                      <td>
                        <ResultadoBadge resultado={solicitud.evaluacion?.resultado} />
                      </td>
                      <td className="text-end">
                        <div className="btn-group btn-group-sm">
                          <button
                            type="button"
                            className="btn btn-soft"
                            onClick={() => setCandidatoCv(candidato)}
                            disabled={!candidato.cvArchivo}
                            title={candidato.cvArchivo ? 'Ver CV del candidato' : 'Postulacion sin CV adjunto'}
                          >
                            <i className="bi bi-file-earmark-pdf" aria-hidden="true" />
                          </button>
                          <Link
                            to={`/analista/solicitudes/${solicitud.id}`}
                            className="btn btn-soft"
                            title={['pendiente', 'en_proceso'].includes(solicitud.estado)
                              ? 'Ver detalle y editar la asignación'
                              : 'Ver detalle de la solicitud'}
                            aria-label={['pendiente', 'en_proceso'].includes(solicitud.estado)
                              ? `Ver y editar solicitud SOL-${String(solicitud.id).padStart(4, '0')}`
                              : `Ver solicitud SOL-${String(solicitud.id).padStart(4, '0')}`}
                          >
                            <i
                              className={`bi ${['pendiente', 'en_proceso'].includes(solicitud.estado) ? 'bi-pencil-square' : 'bi-eye'}`}
                              aria-hidden="true"
                            />
                          </Link>
                          {['pendiente', 'en_proceso'].includes(solicitud.estado) && (
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => {
                                setErrorAccion('');
                                setSolicitudAEliminar(solicitud);
                              }}
                              aria-label={`Eliminar solicitud duplicada SOL-${String(solicitud.id).padStart(4, '0')}`}
                              title="Eliminar solicitud duplicada"
                            >
                              <i className="bi bi-trash3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {visibles.length === 0 && (
                  <tr>
                    <td colSpan={9} className="text-center text-muted-aqua py-4">
                      No hay solicitudes que coincidan con los filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {!cargando && !error && visibles.length > 0 && (
          <div className="card-footer d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
            <small className="text-muted-aqua">
              Mostrando {(paginaActual - 1) * POR_PAGINA + 1}–{Math.min(paginaActual * POR_PAGINA, visibles.length)} de {visibles.length} visibles · Página {paginaActual} de {totalPaginas}
            </small>
            <nav aria-label="Paginacion de solicitudes">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${paginaActual === 1 ? 'disabled' : ''}`}>
                  <button type="button" className="page-link" onClick={() => setPagina((actual) => Math.max(1, actual - 1))}>
                    Anterior
                  </button>
                </li>
                {paginasVisibles.map((numero) => (
                  <li key={numero} className={`page-item ${paginaActual === numero ? 'active' : ''}`}>
                    <button type="button" className="page-link" onClick={() => setPagina(numero)} aria-current={paginaActual === numero ? 'page' : undefined}>
                      {numero}
                    </button>
                  </li>
                ))}
                <li className={`page-item ${paginaActual === totalPaginas ? 'disabled' : ''}`}>
                  <button type="button" className="page-link" onClick={() => setPagina((actual) => Math.min(totalPaginas, actual + 1))}>
                    Siguiente
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        )}
      </div>

      <VisorCvModal candidato={candidatoCv} visible={Boolean(candidatoCv)} onCerrar={() => setCandidatoCv(null)} />

      {solicitudAEliminar && (
        <ConfirmacionModal
          visible
          titulo="Eliminar solicitud duplicada"
          icono="trash3"
          tinte="bg-tint-danger"
          acciones={[
            {
              etiqueta: 'Cancelar',
              onClick: () => {
                if (!eliminando) setSolicitudAEliminar(null);
              },
            },
            {
              etiqueta: eliminando ? 'Eliminando...' : 'Eliminar solicitud',
              variante: 'btn-outline-danger',
              onClick: confirmarEliminacion,
            },
          ]}
        >
          Se eliminará SOL-{String(solicitudAEliminar.id).padStart(4, '0')} y su borrador, transcripción y grabación asociados.
          Esta acción es permanente. Solo se permite antes de que el Evaluador envíe la evaluación; el historial de auditoría se conservará.
        </ConfirmacionModal>
      )}
    </>
  );
}
