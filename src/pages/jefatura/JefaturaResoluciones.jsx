import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';

import PageHeader from '../../components/ui/PageHeader.jsx';
import BotonGuiaUso from '../../components/ui/BotonGuiaUso.jsx';
import { formatearFecha } from '../../mock/solicitudes.js';
import {
  decidirSolicitudJefatura,
  generarResumenJefatura,
  listarSolicitudesJefatura,
} from '../../services/solicitudesApi.js';

const POR_PAGINA = 8;

function ResumenJefatura({ resumen, generadoEn }) {
  if (!resumen) return null;

  const bloques = [
    ['Fortalezas', resumen.fortalezas],
    ['Brechas', resumen.brechas],
    ['Puntos a verificar', resumen.puntosVerificar],
    ['Información faltante', resumen.informacionFaltante],
  ];

  return (
    <div className="jefatura-summary">
      <p className="jefatura-summary__text">{resumen.sintesis}</p>

      {resumen.evidenciasEntrevista?.length > 0 && (
        <div className="jefatura-summary__block">
          <h4 className="jefatura-summary__label">Evidencias de entrevista</h4>
          <ul className="jefatura-summary__list">
            {resumen.evidenciasEntrevista.map((evidencia, indice) => (
              <li key={`${evidencia.cita}-${indice}`}>
                <span className="jefatura-summary__quote">“{evidencia.cita}”</span>
                <span className="jefatura-summary__source">
                  {evidencia.marcaTiempo || 'Sin marca'}
                  {evidencia.competencia ? ` · ${evidencia.competencia}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="row g-4">
        {bloques.map(([titulo, items]) => (
          items?.length > 0 && (
            <div className="col-md-6" key={titulo}>
              <div className="jefatura-summary__block">
                <h4 className="jefatura-summary__label">{titulo}</h4>
                <ul className="jefatura-summary__list">
                  {items.map((item, indice) => <li key={`${titulo}-${indice}`}>{item}</li>)}
                </ul>
              </div>
            </div>
          )
        ))}
      </div>

      <p className="jefatura-summary__note">
        {generadoEn ? `Generado ${formatearFecha(generadoEn)}. ` : ''}
        {resumen.aviso}
      </p>
    </div>
  );
}

function DetalleSolicitud({
  solicitud,
  analisis,
  generandoResumen,
  guardando,
  observacion,
  onCerrar,
  onGenerarResumen,
  onObservacionChange,
  onDecidir,
}) {
  const urlAudio = `backend/api/evaluaciones/audio.php?idSolicitud=${encodeURIComponent(solicitud.id)}`;

  return (
    <div className="jefatura-detail">
      <div className="jefatura-detail__head">
        <div>
          <span className="jefatura-eyebrow">Detalle de la solicitud</span>
          <h3 className="jefatura-detail__title">
            SOL-{String(solicitud.id).padStart(4, '0')} · {solicitud.candidato?.nombreCompleto}
          </h3>
          <p className="jefatura-panel__hint">
            {solicitud.candidato?.familiaCargo} · {solicitud.candidato?.cargo}
          </p>
        </div>
        <button type="button" className="btn btn-soft btn-sm" onClick={onCerrar}>
          Cerrar detalle
        </button>
      </div>

      <section className="jefatura-panel jefatura-panel--summary" aria-labelledby={`resumen-${solicitud.id}`}>
        <div className="jefatura-panel__header">
          <div>
            <span className="jefatura-eyebrow">Apoyo a la decisión</span>
            <h3 className="jefatura-panel__title" id={`resumen-${solicitud.id}`}>
              Resumen ejecutivo para Jefatura
            </h3>
            <p className="jefatura-panel__hint">
              Ordena la evidencia para tu revisión. No recomienda aceptar ni rechazar.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-aqua btn-sm flex-shrink-0"
            onClick={onGenerarResumen}
            disabled={generandoResumen}
          >
            {generandoResumen ? 'Generando...' : 'Generar resumen con IA'}
          </button>
        </div>

        {solicitud.resumenJefatura ? (
          <ResumenJefatura
            resumen={solicitud.resumenJefatura}
            generadoEn={solicitud.resumenGeneradoEn}
          />
        ) : (
          <div className="jefatura-empty">
            Aún no hay un resumen ejecutivo generado para esta solicitud.
          </div>
        )}
      </section>

      <div className="row g-4 mt-2">
        <div className="col-lg-7">
          <section className="jefatura-panel h-100" aria-labelledby={`evaluacion-${solicitud.id}`}>
            <div className="jefatura-panel__header">
              <div>
                <span className="jefatura-eyebrow">Evaluador</span>
                <h3 className="jefatura-panel__title" id={`evaluacion-${solicitud.id}`}>
                  Evaluación recibida
                </h3>
              </div>
              <span className="jefatura-chip jefatura-chip--result">
                {solicitud.evaluacion?.resultado || 'Sin resultado'}
              </span>
            </div>

            <div className="jefatura-data-grid">
              <div>
                <span className="jefatura-data-label">Resultado</span>
                <strong className="jefatura-data-value">
                  {solicitud.evaluacion?.resultado || 'No registrado'}
                </strong>
              </div>
              <div>
                <span className="jefatura-data-label">Asignada</span>
                <strong className="jefatura-data-value">
                  {formatearFecha(solicitud.fechaAsignacion)}
                </strong>
              </div>
            </div>

            <div className="jefatura-text-block">
              <span className="jefatura-data-label">Observaciones del Evaluador:</span>
              <p>{solicitud.evaluacion?.observacion || 'Sin observaciones.'}</p>
            </div>

            {solicitud.evaluacion?.comentarioEntrevista && (
              <div className="jefatura-text-block">
                <span className="jefatura-data-label">Comentario de entrevista:</span>
                <p>{solicitud.evaluacion.comentarioEntrevista}</p>
              </div>
            )}
          </section>
        </div>

        <div className="col-lg-5">
          <section className="jefatura-panel h-100" aria-labelledby={`analisis-${solicitud.id}`}>
            <div className="jefatura-panel__header">
              <div>
                <span className="jefatura-eyebrow">Analista</span>
                <h3 className="jefatura-panel__title" id={`analisis-${solicitud.id}`}>
                  Análisis complementario
                </h3>
              </div>
              <span className="jefatura-score">
                {analisis?.puntaje ?? '—'}<small>/100</small>
              </span>
            </div>
            <p className="jefatura-analysis">
              {analisis?.resumen || 'El Analista aún no ha generado un análisis complementario.'}
            </p>
            <p className="jefatura-panel__hint mb-0">
              Puntaje referencial. No decide por sí solo la selección.
            </p>
          </section>
        </div>
      </div>

      {solicitud.transcripcion && (
        <section className="jefatura-panel mt-4" aria-labelledby={`transcripcion-${solicitud.id}`}>
          <div className="jefatura-panel__header">
            <div>
              <span className="jefatura-eyebrow">Entrevista</span>
              <h3 className="jefatura-panel__title" id={`transcripcion-${solicitud.id}`}>
                Transcripción
              </h3>
            </div>
            <span className="jefatura-panel__hint">Revisa las citas antes de decidir</span>
          </div>
          <details className="jefatura-transcript">
            <summary>Leer transcripción completa</summary>
            <pre>{solicitud.transcripcion}</pre>
          </details>
        </section>
      )}

      {solicitud.nombreAudio && (
        <section className="jefatura-panel mt-4" aria-labelledby={`audio-${solicitud.id}`}>
          <div className="jefatura-panel__header">
            <div>
              <span className="jefatura-eyebrow">Evidencia</span>
              <h3 className="jefatura-panel__title" id={`audio-${solicitud.id}`}>
                Grabación de la entrevista
              </h3>
            </div>
          </div>
          <div className="jefatura-media">
            {solicitud.tipoMime?.startsWith('video/') ? (
              <video controls preload="none" src={urlAudio}>
                Tu navegador no permite reproducir este video.
              </video>
            ) : (
              <audio controls preload="none" src={urlAudio}>
                Tu navegador no permite reproducir este audio.
              </audio>
            )}
          </div>
        </section>
      )}

      <section className="jefatura-decision" aria-labelledby={`decision-${solicitud.id}`}>
        <div className="jefatura-panel__header">
          <div>
            <span className="jefatura-eyebrow">Decisión final</span>
            <h3 className="jefatura-panel__title" id={`decision-${solicitud.id}`}>
              Resolución de Jefatura
            </h3>
            <p className="jefatura-panel__hint">
              La decisión es humana. El resumen de IA es solo un apoyo.
            </p>
          </div>
        </div>

        <label className="form-label" htmlFor={`decision-nota-${solicitud.id}`}>
          Fundamento de la decisión
        </label>
        <textarea
          className="form-control"
          id={`decision-nota-${solicitud.id}`}
          rows={4}
          maxLength={1000}
          minLength={10}
          value={observacion}
          onChange={(evento) => onObservacionChange(evento.target.value)}
          placeholder="Justifica la decisión final."
        />

        <div className="d-flex flex-wrap gap-2 mt-3">
          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={() => onDecidir('aceptar')}
            disabled={guardando}
          >
            Aceptar postulante
          </button>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => onDecidir('rechazar')}
            disabled={guardando}
          >
            Rechazar postulante
          </button>
        </div>
      </section>
    </div>
  );
}

export default function JefaturaResoluciones() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [observaciones, setObservaciones] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(null);
  const [generandoResumen, setGenerandoResumen] = useState(null);
  const [seleccionadaId, setSeleccionadaId] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(1);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    const respuesta = await listarSolicitudesJefatura();
    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudieron cargar las decisiones pendientes.');
      setSolicitudes([]);
    } else {
      setSolicitudes(respuesta.solicitudes ?? []);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const filtradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (termino === '') return solicitudes;

    return solicitudes.filter((solicitud) => {
      const candidato = solicitud.candidato ?? {};
      const texto = [
        `sol-${String(solicitud.id).padStart(4, '0')}`,
        solicitud.id,
        candidato.nombreCompleto,
        candidato.cargo,
        candidato.familiaCargo,
        candidato.correo,
      ].join(' ').toLowerCase();

      return texto.includes(termino);
    });
  }, [solicitudes, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtradas.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);

  async function decidir(solicitud, decision) {
    const nota = (observaciones[solicitud.id] ?? '').trim();
    if (nota.length < 10) {
      setError('Escribe al menos 10 caracteres que fundamenten la decision.');
      return;
    }

    setGuardando(solicitud.id);
    setError('');
    const respuesta = await decidirSolicitudJefatura({
      idSolicitud: solicitud.id,
      decision,
      observaciones: nota,
    });
    setGuardando(null);

    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudo guardar la decision.');
      return;
    }

    setSolicitudes((actuales) => actuales.filter((item) => item.id !== solicitud.id));
    setSeleccionadaId(null);
    setMensaje(`SOL-${String(solicitud.id).padStart(4, '0')}: decision registrada.`);
  }

  async function generarResumen(solicitud) {
    setGenerandoResumen(solicitud.id);
    setError('');
    setMensaje('');

    const respuesta = await generarResumenJefatura(solicitud.id);
    setGenerandoResumen(null);

    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudo generar el resumen ejecutivo.');
      return;
    }

    setSolicitudes((actuales) => actuales.map((item) => (
      item.id === solicitud.id
        ? { ...item, resumenJefatura: respuesta.resumen, resumenGeneradoEn: new Date().toISOString() }
        : item
    )));
    setMensaje(`SOL-${String(solicitud.id).padStart(4, '0')}: resumen ejecutivo generado.`);
  }

  return (
    <>
      <PageHeader
        etiqueta="Modulo Jefatura"
        titulo="Postulantes"
        descripcion="Revisa, busca y resuelve las evaluaciones enviadas por el Evaluador."
        acciones={
          <>
            <BotonGuiaUso guia="jefatura" />
            <button type="button" className="btn btn-soft btn-sm" onClick={cargar} disabled={cargando}>
              <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
              Actualizar
            </button>
          </>
        }
      />

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {mensaje && <div className="alert alert-success" role="status">{mensaje}</div>}

      {cargando ? (
        <div className="aqua-card">
          <div className="card-body text-center py-5">
            <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
            <p className="mb-0 small text-muted-aqua">Cargando solicitudes...</p>
          </div>
        </div>
      ) : solicitudes.length === 0 ? (
        <div className="aqua-card">
          <div className="card-body text-center py-5">
            <i className="bi bi-check2-circle fs-1 text-success d-block mb-3" aria-hidden="true" />
            <h2 className="h6">No hay decisiones pendientes</h2>
            <p className="text-muted-aqua small mb-0">Las solicitudes enviadas por el Evaluador apareceran aqui.</p>
          </div>
        </div>
      ) : (
        <div className="aqua-card jefatura-table-card">
          <div className="card-body">
            <div className="jefatura-toolbar">
              <div>
                <span className="jefatura-eyebrow">Bandeja de revisión</span>
                <h2 className="h5 mb-1">Postulantes pendientes</h2>
                <p className="text-muted-aqua small mb-0">
                  {filtradas.length} {filtradas.length === 1 ? 'coincidencia' : 'coincidencias'} de {solicitudes.length} {solicitudes.length === 1 ? 'postulante' : 'postulantes'}.
                </p>
              </div>
              <div className="jefatura-search">
                <label className="visually-hidden" htmlFor="buscar-postulante">Buscar postulante</label>
                <i className="bi bi-search" aria-hidden="true" />
                <input
                  id="buscar-postulante"
                  className="form-control"
                  type="search"
                  placeholder="Buscar por nombre, folio o cargo..."
                  value={busqueda}
                  onChange={(evento) => {
                    setBusqueda(evento.target.value);
                    setPagina(1);
                  }}
                />
              </div>
            </div>

            <div className="table-responsive">
              <table className="table jefatura-table align-middle mb-0">
                <caption className="visually-hidden">Postulantes pendientes de decisión de Jefatura</caption>
                <thead>
                  <tr>
                    <th scope="col">Folio</th>
                    <th scope="col">Postulante</th>
                    <th scope="col">Cargo</th>
                    <th scope="col">Prioridad</th>
                    <th scope="col">Resultado</th>
                    <th scope="col">Asignada</th>
                    <th scope="col" className="text-end">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((solicitud) => {
                    const candidato = solicitud.candidato ?? {};
                    const seleccionada = seleccionadaId === solicitud.id;

                    return (
                      <Fragment key={solicitud.id}>
                        <tr className={seleccionada ? 'jefatura-row--selected' : ''}>
                          <td className="fw-semibold">SOL-{String(solicitud.id).padStart(4, '0')}</td>
                          <td>
                            <strong className="d-block">{candidato.nombreCompleto}</strong>
                            <span className="jefatura-table__secondary">{candidato.correo}</span>
                          </td>
                          <td>
                            <span className="d-block">{candidato.cargo}</span>
                            <span className="jefatura-table__secondary">{candidato.familiaCargo}</span>
                          </td>
                          <td>
                            <span className="jefatura-chip jefatura-chip--priority">
                              {(solicitud.prioridad || 'normal').toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <span className="jefatura-chip jefatura-chip--result">
                              {solicitud.evaluacion?.resultado || 'Sin resultado'}
                            </span>
                          </td>
                          <td>{formatearFecha(solicitud.fechaAsignacion)}</td>
                          <td className="text-end">
                            <button
                              type="button"
                              className={`btn btn-sm ${seleccionada ? 'btn-soft' : 'btn-aqua'}`}
                              onClick={() => setSeleccionadaId(seleccionada ? null : solicitud.id)}
                              aria-expanded={seleccionada}
                            >
                              {seleccionada ? 'Ocultar' : 'Revisar'}
                            </button>
                          </td>
                        </tr>
                        {seleccionada && (
                          <tr>
                            <td colSpan={7} className="jefatura-detail-cell">
                              <DetalleSolicitud
                                solicitud={solicitud}
                                analisis={solicitud.analisis}
                                generandoResumen={generandoResumen === solicitud.id}
                                guardando={guardando === solicitud.id}
                                observacion={observaciones[solicitud.id] ?? ''}
                                onCerrar={() => setSeleccionadaId(null)}
                                onGenerarResumen={() => generarResumen(solicitud)}
                                onObservacionChange={(valor) => setObservaciones((actual) => ({
                                  ...actual,
                                  [solicitud.id]: valor,
                                }))}
                                onDecidir={(decision) => decidir(solicitud, decision)}
                              />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                  {visibles.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-5 text-muted-aqua">
                        No se encontraron postulantes con ese criterio.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPaginas > 1 && (
              <nav className="jefatura-pagination" aria-label="Paginación de postulantes">
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setPagina((actual) => Math.max(1, actual - 1))}
                  disabled={paginaActual === 1}
                >
                  Anterior
                </button>
                <span className="small text-muted-aqua">
                  Página {paginaActual} de {totalPaginas}
                </span>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setPagina((actual) => Math.min(totalPaginas, actual + 1))}
                  disabled={paginaActual === totalPaginas}
                >
                  Siguiente
                </button>
              </nav>
            )}
          </div>
        </div>
      )}
    </>
  );
}
