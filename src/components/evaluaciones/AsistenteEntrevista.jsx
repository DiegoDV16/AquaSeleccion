import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  obtenerEntrevista,
  transcribirEntrevista,
} from '../../services/llm.jsx';

function formatearTamano(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AsistenteEntrevista({
  idSolicitud,
  deshabilitado = false,
  onTranscripcionPreparada,
}) {
  const [consentimiento, setConsentimiento] = useState(false);
  const [audio, setAudio] = useState(null);
  const [segmentos, setSegmentos] = useState([]);
  const [tipoMime, setTipoMime] = useState('');
  const [hablante, setHablante] = useState('');
  const [transcripcion, setTranscripcion] = useState('');
  const [procesando, setProcesando] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const hablantes = useMemo(
    () => [...new Set(segmentos.map((segmento) => segmento.hablante).filter(Boolean))],
    [segmentos],
  );

  const informarTranscripcionPreparada = useCallback((hablanteSeleccionado, textoSeleccionado) => {
    const textoLimpio = textoSeleccionado.trim();
    onTranscripcionPreparada?.(
      hablanteSeleccionado && textoLimpio.length >= 30
        ? { hablante: hablanteSeleccionado, transcripcion: textoLimpio }
        : null,
    );
  }, [onTranscripcionPreparada]);

  useEffect(() => {
    let vigente = true;
    setConsentimiento(false);
    setAudio(null);
    setSegmentos([]);
    setTipoMime('');
    setHablante('');
    setTranscripcion('');
    setError('');
    setMensaje('');
    onTranscripcionPreparada?.(null);

    obtenerEntrevista(idSolicitud).then((respuesta) => {
      if (!vigente) return;
      if (!respuesta?.ok) {
        setError(respuesta?.mensaje ?? 'No se pudo cargar la transcripcion.');
        return;
      }

      const entrevista = respuesta.entrevista;
      if (!entrevista) return;
      setConsentimiento(entrevista.consentimiento);
      setTipoMime(entrevista.tipoMime ?? '');
      setSegmentos(entrevista.segmentos ?? []);
      setHablante(entrevista.hablantePostulante ?? '');
      setTranscripcion(entrevista.transcripcion ?? '');
      if (entrevista.transcripcion) {
        informarTranscripcionPreparada(
          entrevista.hablantePostulante ?? '',
          entrevista.transcripcion,
        );
        setMensaje('La transcripcion ya esta guardada y vinculada a esta evaluacion.');
      }
    });

    return () => {
      vigente = false;
    };
  }, [idSolicitud, informarTranscripcionPreparada, onTranscripcionPreparada]);

  function seleccionarHablante(evento) {
    const seleccionado = evento.target.value;
    const textoSeleccionado = segmentos
      .filter((segmento) => segmento.hablante === seleccionado)
      .map((segmento) => `${segmento.marcaTiempo || ''} ${segmento.texto}`.trim())
      .join('\n');

    setHablante(seleccionado);
    setTranscripcion(textoSeleccionado);
    informarTranscripcionPreparada(seleccionado, textoSeleccionado);
    setError('');
  }

  async function transcribirAudio() {
    if (!audio || !consentimiento || procesando || deshabilitado) return;

    setProcesando('transcripcion');
    setError('');
    setMensaje('');

    const respuesta = await transcribirEntrevista({
      idSolicitud,
      consentimiento: '1',
      audio,
    });

    setProcesando('');
    if (!respuesta?.ok) {
      const mensajeError = respuesta?.mensaje ?? 'No se pudo transcribir el audio.';
      setError(
        /permisos/i.test(mensajeError)
          ? 'La sesión activa no corresponde a un Evaluador. Cierra sesión en todas las pestañas e ingresa nuevamente con la cuenta de Evaluador.'
          : mensajeError,
      );
      return;
    }

    setSegmentos(respuesta.segmentos ?? []);
    setTipoMime(audio.type);
    setHablante('');
    setTranscripcion('');
    informarTranscripcionPreparada('', '');
    setMensaje('Transcripcion lista. Selecciona la voz del postulante y revisa el texto antes de enviarlo a Jefatura.');
  }

  const urlAudio = `backend/api/evaluaciones/audio.php?idSolicitud=${encodeURIComponent(idSolicitud)}`;
  const tieneEntrevista = segmentos.length > 0 || Boolean(tipoMime);
  const puedeTranscribir = Boolean(audio && consentimiento && !deshabilitado && !procesando);

  return (
    <section className="aqua-card mt-3 asistente-entrevista" aria-labelledby="asistente-entrevista-titulo">
      <div className="card-header asistente-entrevista__header">
        <div>
          <span className="asistente-entrevista__eyebrow">Evidencia de entrevista</span>
          <h2 className="asistente-entrevista__title" id="asistente-entrevista-titulo">
            Grabacion y transcripcion
          </h2>
          <p className="asistente-entrevista__subtitle">
            Procesa el audio con Gemini y deja la transcripcion revisada para Jefatura.
          </p>
        </div>
        <span className={`asistente-status ${consentimiento ? 'is-ready' : 'is-pending'}`}>
          <i className={`bi ${consentimiento ? 'bi-check2-circle' : 'bi-hourglass-split'}`} aria-hidden="true" />
          {consentimiento ? 'Consentimiento registrado' : 'Consentimiento pendiente'}
        </span>
      </div>

      <div className="card-body">
        <div className="asistente-note" role="note">
          <i className="bi bi-google" aria-hidden="true" />
          <div>
            <strong>Procesamiento con Google Gemini</strong>
            <p>
              Al enviar la evaluacion a Jefatura se adjuntaran la grabacion y la transcripcion revisada.
              No se conecta ni se extrae contenido directamente desde Google Meet.
            </p>
          </div>
        </div>

        {error && <div className="alert alert-danger small" role="alert">{error}</div>}
        {mensaje && <div className="alert alert-info small" role="status">{mensaje}</div>}

        <div className="row g-4 mt-3">
          <div className="col-lg-6">
            <section className="asistente-panel h-100" aria-labelledby="paso-consentimiento">
              <div className="asistente-panel__head">
                <span className="asistente-step">1</span>
                <div>
                  <h3 className="asistente-panel__title" id="paso-consentimiento">Consentimiento</h3>
                  <p className="asistente-panel__hint">Requisito obligatorio antes de procesar el audio.</p>
                </div>
              </div>

              <div className={`asistente-consent ${consentimiento ? 'is-checked' : ''}`}>
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="consentimiento-entrevista"
                  checked={consentimiento}
                  onChange={(evento) => setConsentimiento(evento.target.checked)}
                  disabled={deshabilitado || Boolean(procesando)}
                />
                <label className="form-check-label" htmlFor="consentimiento-entrevista">
                  Confirmo que el postulante fue informado y otorgo consentimiento explicito para grabar y
                  procesar su entrevista con Google Gemini.
                </label>
              </div>
            </section>
          </div>

          <div className="col-lg-6">
            <section className="asistente-panel h-100" aria-labelledby="paso-archivo">
              <div className="asistente-panel__head">
                <span className="asistente-step">2</span>
                <div>
                  <h3 className="asistente-panel__title" id="paso-archivo">Archivo de entrevista</h3>
                  <p className="asistente-panel__hint">Audio o video completo, maximo 250 MB.</p>
                </div>
              </div>

              <label className="asistente-upload" htmlFor="audio-entrevista">
                <i className="bi bi-cloud-arrow-up" aria-hidden="true" />
                <span>
                  <strong>Audio o video completo de la entrevista</strong>
                  <small>MP3, M4A, WAV, WEBM, OGG o MP4</small>
                </span>
                <span className="btn btn-soft btn-sm">Seleccionar archivo</span>
              </label>
              <input
                className="visually-hidden"
                type="file"
                id="audio-entrevista"
                accept=".mp3,.m4a,.wav,.webm,.ogg,.mp4,audio/*,video/mp4"
                onChange={(evento) => {
                  setAudio(evento.target.files?.[0] ?? null);
                  setSegmentos([]);
                  setHablante('');
                  setTranscripcion('');
                  setTipoMime('');
                  informarTranscripcionPreparada('', '');
                  setError('');
                  setMensaje('');
                }}
                disabled={deshabilitado || Boolean(procesando)}
              />

              {audio ? (
                <div className="asistente-file">
                  <i className="bi bi-file-earmark-play" aria-hidden="true" />
                  <div>
                    <strong>{audio.name}</strong>
                    <span>{formatearTamano(audio.size)} · listo para procesar</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-link btn-sm ms-auto"
                    onClick={() => setAudio(null)}
                    disabled={deshabilitado || Boolean(procesando)}
                  >
                    Quitar
                  </button>
                </div>
              ) : (
                <p className="asistente-panel__hint mb-0">Todavia no has seleccionado un archivo.</p>
              )}

              <button
                type="button"
                className="btn btn-aqua w-100 mt-3"
                onClick={transcribirAudio}
                disabled={!puedeTranscribir}
              >
                {procesando === 'transcripcion' ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    Transcribiendo...
                  </>
                ) : (
                  <>
                    <i className="bi bi-soundwave me-1" aria-hidden="true" />
                    Subir y transcribir audio
                  </>
                )}
              </button>
            </section>
          </div>
        </div>

        {segmentos.length > 0 && (
          <section className="asistente-panel mt-4" aria-labelledby="paso-hablante">
            <div className="asistente-panel__head">
              <span className="asistente-step">3</span>
              <div>
                <h3 className="asistente-panel__title" id="paso-hablante">Voz del postulante</h3>
                <p className="asistente-panel__hint">Selecciona la voz que corresponde al postulante.</p>
              </div>
            </div>
            <label className="form-label" htmlFor="hablante-postulante">
              Hablante correspondiente al postulante
            </label>
            <select
              className="form-select"
              id="hablante-postulante"
              value={hablante}
              onChange={seleccionarHablante}
              disabled={deshabilitado || Boolean(procesando)}
            >
              <option value="">Selecciona el hablante</option>
              {hablantes.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
            </select>
          </section>
        )}

        <section className="asistente-panel mt-4" aria-labelledby="paso-transcripcion">
          <div className="asistente-panel__head">
            <span className="asistente-step">4</span>
            <div>
              <h3 className="asistente-panel__title" id="paso-transcripcion">Transcripcion revisada</h3>
              <p className="asistente-panel__hint">Corrige nombres y terminos antes de enviar a Jefatura.</p>
            </div>
            <span className="asistente-counter">{transcripcion.length.toLocaleString('es-CL')} / 80.000</span>
          </div>

          <label className="visually-hidden" htmlFor="transcripcion-entrevista">
            Transcripcion del postulante
          </label>
          <textarea
            className="form-control asistente-textarea"
            id="transcripcion-entrevista"
            rows={10}
            maxLength={80000}
            value={transcripcion}
            onChange={(evento) => {
              const textoActualizado = evento.target.value;
              setTranscripcion(textoActualizado);
              informarTranscripcionPreparada(hablante, textoActualizado);
            }}
            disabled={deshabilitado || Boolean(procesando)}
            placeholder="La transcripcion aparecera aqui. Selecciona la voz del postulante y revisa el texto."
          />
          <div className="form-text">Minimo 30 caracteres para habilitar el envio a Jefatura.</div>
        </section>

        {tieneEntrevista && tipoMime && (
          <section className="asistente-panel mt-4" aria-labelledby="paso-evidencia">
            <div className="asistente-panel__head">
              <span className="asistente-step asistente-step--media">
                <i className="bi bi-play-fill" aria-hidden="true" />
              </span>
              <div>
                <h3 className="asistente-panel__title" id="paso-evidencia">Evidencia de la entrevista</h3>
                <p className="asistente-panel__hint">Reproduce la grabacion mientras revisas la transcripcion.</p>
              </div>
            </div>
            <div className="asistente-media">
              {tipoMime.startsWith('video/') ? (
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
      </div>
    </section>
  );
}
