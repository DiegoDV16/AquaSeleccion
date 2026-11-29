import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  obtenerEntrevista,
  transcribirEntrevista,
} from '../../services/llm.jsx';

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
      setError(respuesta?.mensaje ?? 'No se pudo transcribir el audio.');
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

  return (
    <section className="aqua-card mt-3" aria-labelledby="asistente-entrevista-titulo">
      <div className="card-header" id="asistente-entrevista-titulo">
        <i className="bi bi-soundwave me-2" aria-hidden="true" />
        Grabacion y transcripcion de entrevista
      </div>
      <div className="card-body">
        <div className="alert alert-warning small" role="note">
          El audio se procesa con Google Gemini. Al enviar la evaluacion a Jefatura se adjuntaran la
          grabacion y la transcripcion revisada. No se conecta ni se extrae contenido directamente desde Google Meet.
        </div>

        {error && <div className="alert alert-danger small" role="alert">{error}</div>}
        {mensaje && <div className="alert alert-info small" role="status">{mensaje}</div>}

        <div className="form-check mb-3">
          <input
            className="form-check-input"
            type="checkbox"
            id="consentimiento-entrevista"
            checked={consentimiento}
            onChange={(evento) => setConsentimiento(evento.target.checked)}
            disabled={deshabilitado || Boolean(procesando)}
          />
          <label className="form-check-label small" htmlFor="consentimiento-entrevista">
            Confirmo que el postulante fue informado y otorgo consentimiento explicito para grabar y
            procesar su entrevista con Google Gemini.
          </label>
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="audio-entrevista">Audio o video completo de la entrevista</label>
          <input
            className="form-control"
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
          <div className="form-text">
            MP3, M4A, WAV, WEBM, OGG o MP4; maximo 250 MB. La carga requiere que PHP este configurado
            para admitir ese tamano.
          </div>
          <button
            type="button"
            className="btn btn-soft btn-sm mt-2"
            onClick={transcribirAudio}
            disabled={!audio || !consentimiento || deshabilitado || Boolean(procesando)}
          >
            {procesando === 'transcripcion' ? 'Transcribiendo...' : 'Subir y transcribir audio'}
          </button>
        </div>

        {segmentos.length > 0 && (
          <div className="mb-3">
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
          </div>
        )}

        <label className="form-label" htmlFor="transcripcion-entrevista">
          Transcripcion del postulante
        </label>
        <textarea
          className="form-control"
          id="transcripcion-entrevista"
          rows={8}
          maxLength={80000}
          value={transcripcion}
          onChange={(evento) => {
            const textoActualizado = evento.target.value;
            setTranscripcion(textoActualizado);
            informarTranscripcionPreparada(hablante, textoActualizado);
          }}
          disabled={deshabilitado || Boolean(procesando)}
          placeholder="Transcribe el audio y selecciona la voz del postulante."
        />
        <div className="form-text">{transcripcion.length}/80.000 caracteres · minimo 30.</div>

        {segmentos.length > 0 && tipoMime && (
          <div className="mt-3">
            {tipoMime.startsWith('video/') ? (
              <video controls preload="none" src={urlAudio} style={{ maxWidth: '100%', maxHeight: '360px' }}>
                Tu navegador no permite reproducir este video.
              </video>
            ) : (
              <audio controls preload="none" src={urlAudio}>
                Tu navegador no permite reproducir este audio.
              </audio>
            )}
          </div>
        )}

      </div>
    </section>
  );
}
