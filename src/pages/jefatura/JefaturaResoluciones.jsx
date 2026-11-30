import { useCallback, useEffect, useState } from 'react';

import PageHeader from '../../components/ui/PageHeader.jsx';
import { formatearFecha } from '../../mock/solicitudes.js';
import {
  decidirSolicitudJefatura,
  generarResumenJefatura,
  listarSolicitudesJefatura,
} from '../../services/solicitudesApi.js';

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

      <div className="row g-3">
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

export default function JefaturaResoluciones() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [observaciones, setObservaciones] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(null);
  const [generandoResumen, setGenerandoResumen] = useState(null);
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
        titulo="Decisiones de postulantes"
        descripcion="Revisa la evaluación, transcripción y grabación enviadas directamente por el Evaluador."
        acciones={
          <button type="button" className="btn btn-soft btn-sm" onClick={cargar} disabled={cargando}>
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
            Actualizar
          </button>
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
        <div className="d-flex flex-column gap-4">
          {solicitudes.map((solicitud) => {
            const candidato = solicitud.candidato;
            const analisis = solicitud.analisis;
            const urlAudio = `backend/api/evaluaciones/audio.php?idSolicitud=${encodeURIComponent(solicitud.id)}`;

            return (
              <article className="aqua-card jefatura-card" key={solicitud.id}>
                <div className="card-header jefatura-card__header">
                  <div>
                    <span className="jefatura-eyebrow">
                      SOL-{String(solicitud.id).padStart(4, '0')}
                    </span>
                    <h2 className="jefatura-card__title">{candidato?.nombreCompleto}</h2>
                    <p className="jefatura-card__meta">
                      {candidato?.familiaCargo} · {candidato?.cargo}
                    </p>
                  </div>
                  <div className="jefatura-card__badges">
                    <span className="jefatura-chip jefatura-chip--priority">
                      Prioridad {solicitud.prioridad || 'normal'}
                    </span>
                    <span className="jefatura-chip jefatura-chip--status">
                      Pendiente de decisión
                    </span>
                  </div>
                </div>

                <div className="card-body">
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
                        onClick={() => generarResumen(solicitud)}
                        disabled={generandoResumen === solicitud.id}
                      >
                        {generandoResumen === solicitud.id ? 'Generando...' : 'Generar resumen con IA'}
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

                  <div className="row g-3 mt-1">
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
                    <section className="jefatura-panel mt-3" aria-labelledby={`transcripcion-${solicitud.id}`}>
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
                    <section className="jefatura-panel mt-3" aria-labelledby={`audio-${solicitud.id}`}>
                      <div className="jefatura-panel__header">
                        <div>
                          <span className="jefatura-eyebrow">Evidencia</span>
                          <h3 className="jefatura-panel__title" id={`audio-${solicitud.id}`}>
                            Grabación de la entrevista
                          </h3>
                        </div>
                      </div>
                      <div className="jefatura-media">
                        {solicitud.tipoMime.startsWith('video/') ? (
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
                      value={observaciones[solicitud.id] ?? ''}
                      onChange={(evento) => setObservaciones((actual) => ({
                        ...actual,
                        [solicitud.id]: evento.target.value,
                      }))}
                      placeholder="Justifica la decisión final."
                    />

                    <div className="d-flex flex-wrap gap-2 mt-3">
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() => decidir(solicitud, 'aceptar')}
                        disabled={guardando === solicitud.id}
                      >
                        Aceptar postulante
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => decidir(solicitud, 'rechazar')}
                        disabled={guardando === solicitud.id}
                      >
                        Rechazar postulante
                      </button>
                    </div>
                  </section>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
