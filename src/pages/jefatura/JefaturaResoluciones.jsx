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

  return (
    <div className="border rounded-3 p-3 mt-3 bg-white">
      <h4 className="h6 mb-2">Resumen ejecutivo</h4>
      <p className="small mb-3">{resumen.sintesis}</p>

      {resumen.evidenciasEntrevista?.length > 0 && (
        <>
          <h5 className="h6 small text-uppercase text-muted-aqua">Evidencias de entrevista</h5>
          <ul className="small mb-3">
            {resumen.evidenciasEntrevista.map((evidencia, indice) => (
              <li key={`${evidencia.cita}-${indice}`}>
                <strong>{evidencia.marcaTiempo || 'Sin marca'}:</strong> “{evidencia.cita}”
                {evidencia.competencia && <span className="text-muted-aqua"> · {evidencia.competencia}</span>}
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="row g-3">
        {[
          ['Fortalezas', resumen.fortalezas],
          ['Brechas', resumen.brechas],
          ['Puntos a verificar', resumen.puntosVerificar],
          ['Información faltante', resumen.informacionFaltante],
        ].map(([titulo, items]) => (
          items?.length > 0 && (
            <div className="col-md-6" key={titulo}>
              <h5 className="h6 small text-uppercase text-muted-aqua">{titulo}</h5>
              <ul className="small mb-0">
                {items.map((item, indice) => <li key={`${titulo}-${indice}`}>{item}</li>)}
              </ul>
            </div>
          )
        ))}
      </div>

      <p className="form-text mb-0 mt-3">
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
        <div className="d-flex flex-column gap-3">
          {solicitudes.map((solicitud) => {
            const candidato = solicitud.candidato;
            const analisis = solicitud.analisis;
            return (
              <article className="aqua-card" key={solicitud.id}>
                <div className="card-header d-flex flex-wrap justify-content-between gap-2">
                  <span className="fw-semibold">SOL-{String(solicitud.id).padStart(4, '0')} · {candidato?.nombreCompleto}</span>
                  <span>{candidato?.familiaCargo} · {candidato?.cargo}</span>
                </div>
                <div className="card-body">
                  <div className="border rounded-3 p-3 mb-3 bg-light">
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                      <div>
                        <h3 className="h6 mb-1">Resumen ejecutivo para Jefatura</h3>
                        <p className="small text-muted-aqua mb-0">
                          Ordena la evidencia para tu revisión. No recomienda aceptar ni rechazar.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-aqua btn-sm"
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
                      <p className="small text-muted-aqua mb-0 mt-3">
                        Aún no hay un resumen ejecutivo generado para esta solicitud.
                      </p>
                    )}
                  </div>

                  <div className="row g-3">
                    <div className="col-md-8">
                      <h3 className="h6">Análisis del Analista (opcional)</h3>
                      <p className="small">
                        {analisis?.resumen || 'El Analista aún no genera un análisis complementario; la solicitud ya está disponible para decisión.'}
                      </p>
                      <p className="small mb-2">
                        Puntaje referencial: <strong>{analisis?.puntaje ?? '—'}/100</strong>
                        {' · '}Resultado del Evaluador: <strong>{solicitud.evaluacion?.resultado ?? '—'}</strong>
                      </p>
                      <p className="small">
                        <strong>Observaciones del Evaluador:</strong> {solicitud.evaluacion?.observacion || 'Sin observaciones.'}
                      </p>
                      {solicitud.evaluacion?.comentarioEntrevista && (
                        <p className="small"><strong>Comentario de entrevista:</strong> {solicitud.evaluacion.comentarioEntrevista}</p>
                      )}
                      <p className="form-text">Asignada {formatearFecha(solicitud.fechaAsignacion)}</p>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label" htmlFor={`decision-nota-${solicitud.id}`}>
                        Fundamento de la decision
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
                        placeholder="Justifica la decision final."
                      />
                    </div>
                  </div>
                  {solicitud.transcripcion && (
                    <details className="mt-3">
                      <summary className="fw-semibold">Leer transcripción de la entrevista</summary>
                      <pre className="small bg-light border rounded p-3 mt-2 mb-0" style={{ maxHeight: '320px', overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                        {solicitud.transcripcion}
                      </pre>
                    </details>
                  )}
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
                    {solicitud.nombreAudio && (
                      solicitud.tipoMime.startsWith('video/') ? (
                        <video
                          className="ms-auto"
                          controls
                          preload="none"
                          src={`backend/api/evaluaciones/audio.php?idSolicitud=${encodeURIComponent(solicitud.id)}`}
                          style={{ maxWidth: '100%', maxHeight: '320px' }}
                        >
                          Tu navegador no permite reproducir este video.
                        </video>
                      ) : (
                        <audio
                          className="ms-auto"
                          controls
                          preload="none"
                          src={`backend/api/evaluaciones/audio.php?idSolicitud=${encodeURIComponent(solicitud.id)}`}
                        >
                          Tu navegador no permite reproducir este audio.
                        </audio>
                      )
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
