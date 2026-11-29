import { useCallback, useEffect, useState } from 'react';

import PageHeader from '../../components/ui/PageHeader.jsx';
import { formatearFecha } from '../../mock/solicitudes.js';
import { decidirSolicitudJefatura, listarSolicitudesJefatura } from '../../services/solicitudesApi.js';

export default function JefaturaResoluciones() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [observaciones, setObservaciones] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(null);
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
                  <div className="row g-3">
                    <div className="col-md-8">
                      <h3 className="h6">Resumen de IA (orientativo y opcional)</h3>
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
