import { useEffect, useMemo, useState } from 'react';

import { descargarCv } from '../../services/candidatosApi.js';
import { revisarSolicitudAnalista } from '../../services/solicitudesApi.js';
import { analizarEntrevista, obtenerEntrevista } from '../../services/llm.jsx';
import {
  contarPreguntasConfirmadas,
  MIN_PREGUNTAS_RESPONDIDAS,
  PREGUNTAS_ENTREVISTA,
} from './preguntasEntrevista.js';

function extensionArchivo(ruta) {
  return String(ruta ?? '').split('.').pop()?.toLowerCase() ?? '';
}

export default function RevisionEntrevistaAnalista({
  idSolicitud,
  candidato,
  cargo,
  estado,
  onActualizada,
}) {
  const [entrevista, setEntrevista] = useState(null);
  const [criterios, setCriterios] = useState('');
  const [cvTexto, setCvTexto] = useState('');
  const [analisis, setAnalisis] = useState(null);
  const [preguntasSugeridas, setPreguntasSugeridas] = useState([]);
  const [preguntasConfirmadas, setPreguntasConfirmadas] = useState([]);
  const [observaciones, setObservaciones] = useState('');
  const [procesando, setProcesando] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const editando = estado === 'pendiente_analista';
  const puedeAnalizar = editando || estado === 'pendiente_jefatura';
  const totalConfirmadas = useMemo(
    () => contarPreguntasConfirmadas(preguntasConfirmadas),
    [preguntasConfirmadas],
  );
  const sugerenciasPorId = useMemo(
    () => new Map(preguntasSugeridas.map((pregunta) => [pregunta.id, pregunta])),
    [preguntasSugeridas],
  );

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    obtenerEntrevista(idSolicitud).then((respuesta) => {
      if (!vigente) return;
      if (!respuesta?.ok) {
        setError(respuesta?.mensaje ?? 'No se pudo cargar la entrevista.');
      } else {
        const actual = respuesta.entrevista;
        setEntrevista(actual);
        setCriterios(actual?.criterios ?? '');
        setAnalisis(actual?.analisis ?? null);
        setPreguntasSugeridas(actual?.preguntasSugeridas ?? []);
      }
      setCargando(false);
    });

    return () => {
      vigente = false;
    };
  }, [idSolicitud]);

  async function obtenerTextoCv() {
    if (cvTexto.trim()) return cvTexto.trim();
    const extension = extensionArchivo(candidato?.cvArchivo);
    if (!candidato?.cvArchivo || extension === 'pdf') return '';
    if (extension !== 'docx' || !candidato?.id) {
      throw new Error('Pega manualmente el texto del CV; el formato .doc no se puede extraer automaticamente.');
    }

    const descarga = await descargarCv(candidato.id);
    if (!descarga?.ok) {
      throw new Error(descarga?.mensaje ?? 'No se pudo descargar el CV.');
    }
    const { default: mammoth } = await import('mammoth/mammoth.browser');
    const extraido = await mammoth.extractRawText({ arrayBuffer: await descarga.blob.arrayBuffer() });
    const texto = extraido.value.trim();
    if (!texto) throw new Error('No se encontro texto legible en el DOCX; pegalo manualmente.');
    return texto;
  }

  async function analizar() {
    if (!entrevista?.transcripcion || criterios.trim().length < 20 || procesando || !puedeAnalizar) return;
    setProcesando('analisis');
    setError('');
    setMensaje('');
    try {
      const textoCv = await obtenerTextoCv();
      const respuesta = await analizarEntrevista({
        idSolicitud,
        criterios: criterios.trim(),
        cvTexto: textoCv,
      });
      if (!respuesta?.ok) {
        setError(respuesta?.mensaje ?? 'No se pudo analizar la entrevista.');
        return;
      }
      setAnalisis(respuesta.analisis);
      setPreguntasSugeridas(respuesta.preguntas ?? []);
      setPreguntasConfirmadas([]);
      setMensaje(editando
        ? 'Analisis generado. Verifica cada cita y confirma manualmente las respuestas antes de aprobar.'
        : 'Analisis complementario generado. La solicitud ya esta en Jefatura y este analisis no bloquea su decision.');
    } catch (errorAnalisis) {
      setError(errorAnalisis.message || 'No se pudo preparar el CV para el analisis.');
    } finally {
      setProcesando('');
    }
  }

  function alternarPregunta(idPregunta) {
    setPreguntasConfirmadas((actuales) => actuales.includes(idPregunta)
      ? actuales.filter((id) => id !== idPregunta)
      : [...actuales, idPregunta]);
  }

  async function descargarInforme() {
    if (!analisis || procesando) return;
    setProcesando('informe');
    setError('');
    try {
      const { crearInformeDocx } = await import('../../services/entrevistaDocx.js');
      const blob = await crearInformeDocx({
        analisis,
        candidato: candidato?.nombreCompleto ?? 'No informado',
        cargo: cargo || 'No informado',
        criterios,
        fecha: new Date().toLocaleDateString('es-CL'),
        transcripcion: entrevista?.transcripcion ?? '',
      });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `informe_entrevista_SOL-${String(idSolicitud).padStart(4, '0')}.docx`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('No se pudo crear el informe DOCX.');
    } finally {
      setProcesando('');
    }
  }

  async function revisar(accion) {
    if (procesando) return;
    if (observaciones.trim().length < 20) {
      setError('Escribe al menos 20 caracteres en las observaciones de revision.');
      return;
    }
    if (accion === 'aprobar' && (!analisis || totalConfirmadas < MIN_PREGUNTAS_RESPONDIDAS)) {
      setError('Para aprobar, genera el analisis y confirma al menos 5 de las 7 respuestas.');
      return;
    }

    setProcesando(accion);
    setError('');
    const respuesta = await revisarSolicitudAnalista({
      idSolicitud,
      accion,
      observaciones: observaciones.trim(),
      preguntasConfirmadas: JSON.stringify(preguntasConfirmadas),
    });
    setProcesando('');
    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudo guardar la revision.');
      return;
    }
    setMensaje(
      accion === 'aprobar'
        ? 'Revision aprobada. El Evaluador puede remitir la solicitud a Jefatura.'
        : accion === 'devolver'
          ? 'Solicitud devuelta al Evaluador.'
          : 'Se registro que la solicitud no continua.',
    );
    onActualizada?.();
  }

  const urlAudio = `backend/api/evaluaciones/audio.php?idSolicitud=${encodeURIComponent(idSolicitud)}`;

  return (
    <section className="aqua-card mt-3" aria-labelledby="revision-entrevista-titulo">
      <div className="card-header" id="revision-entrevista-titulo">
        <i className="bi bi-soundwave me-2" aria-hidden="true" />
        Revision de entrevista e IA
      </div>
      <div className="card-body">
        {cargando ? (
          <div className="text-center py-4">
            <div className="spinner-border spinner-border-sm text-primary me-2" role="status" aria-hidden="true" />
            <span className="small">Cargando transcripcion...</span>
          </div>
        ) : !entrevista ? (
          <div className="alert alert-warning mb-0">
            El Evaluador aun no ha cargado una grabacion consentida.
          </div>
        ) : (
          <>
            <div className="alert alert-info small" role="note">
              {editando
                ? 'Solicitud antigua pendiente de revision: la IA ofrece sugerencias y un puntaje referencial; no decide la seleccion. Para aprobar este flujo anterior, confirma manualmente al menos 5 de 7 preguntas.'
                : 'El Evaluador ya envio la solicitud directamente a Jefatura. Puedes generar un analisis complementario; no es requisito ni bloquea la decision final.'}
            </div>
            {error && <div className="alert alert-danger small" role="alert">{error}</div>}
            {mensaje && <div className="alert alert-success small" role="status">{mensaje}</div>}

            {entrevista.tipoMime.startsWith('video/') ? (
              <video controls preload="none" src={urlAudio} style={{ maxWidth: '100%', maxHeight: '360px' }}>
                Tu navegador no permite reproducir este video.
              </video>
            ) : (
              <audio controls preload="none" src={urlAudio}>
                Tu navegador no permite reproducir este audio.
              </audio>
            )}
            <p className="form-text">Archivo: {entrevista.nombreArchivo}</p>

            <label className="form-label mt-2" htmlFor={`transcripcion-analista-${idSolicitud}`}>
              Transcripcion recibida del Evaluador
            </label>
            <textarea
              className="form-control bg-light"
              id={`transcripcion-analista-${idSolicitud}`}
              rows={8}
              value={entrevista.transcripcion ?? ''}
              readOnly
            />
            {!entrevista.transcripcion && (
              <div className="alert alert-warning mt-2 mb-0">El Evaluador aun no ha guardado la transcripcion.</div>
            )}

            {puedeAnalizar && entrevista.transcripcion && (
              <>
                <div className="row g-3 mt-1">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor={`criterios-analista-${idSolicitud}`}>Criterios del cargo</label>
                    <textarea
                      className="form-control"
                      id={`criterios-analista-${idSolicitud}`}
                      rows={4}
                      maxLength={4000}
                      value={criterios}
                      onChange={(evento) => setCriterios(evento.target.value)}
                      placeholder="Competencias o requisitos laborales relevantes."
                    />
                    <div className="form-text">Minimo 20 caracteres.</div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor={`cv-analista-${idSolicitud}`}>Texto del CV (opcional)</label>
                    <textarea
                      className="form-control"
                      id={`cv-analista-${idSolicitud}`}
                      rows={4}
                      maxLength={60000}
                      value={cvTexto}
                      onChange={(evento) => setCvTexto(evento.target.value)}
                      placeholder="El PDF se carga automaticamente. Para DOC/DOCX puedes pegar el texto."
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-aqua btn-sm mt-3"
                  onClick={analizar}
                  disabled={Boolean(procesando) || criterios.trim().length < 20}
                >
                  {procesando === 'analisis' ? 'Analizando...' : 'Analizar CV y entrevista con IA'}
                </button>
              </>
            )}

            {analisis && (
              <div className="border rounded p-3 mt-3">
                <div className="d-flex flex-wrap gap-3 align-items-center">
                  <h3 className="h6 mb-0">Resultado orientativo de IA</h3>
                  <span className="badge text-bg-primary">{analisis.puntaje}/100</span>
                </div>
                <p className="small mt-2">{analisis.resumen}</p>
                <div className="row">
                  <div className="col-md-6">
                    <strong className="small">Fortalezas</strong>
                    <ul className="small">{(analisis.fortalezas ?? []).map((item, indice) => <li key={`f-${indice}`}>{item}</li>)}</ul>
                  </div>
                  <div className="col-md-6">
                    <strong className="small">Brechas</strong>
                    <ul className="small">{(analisis.brechas ?? []).map((item, indice) => <li key={`b-${indice}`}>{item}</li>)}</ul>
                  </div>
                </div>
                <button type="button" className="btn btn-soft btn-sm" onClick={descargarInforme} disabled={Boolean(procesando)}>
                  {procesando === 'informe' ? 'Creando DOCX...' : 'Descargar informe DOCX'}
                </button>
              </div>
            )}

            {editando && (
              <div className="mt-4">
                <h3 className="h6">Verificacion humana de las 7 preguntas</h3>
                {PREGUNTAS_ENTREVISTA.map((pregunta) => {
                  const sugerencia = sugerenciasPorId.get(pregunta.id);
                  return (
                    <div className="border rounded p-2 mb-2" key={pregunta.id}>
                      <div className="form-check">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id={`confirmar-${pregunta.id}-${idSolicitud}`}
                          checked={preguntasConfirmadas.includes(pregunta.id)}
                          onChange={() => alternarPregunta(pregunta.id)}
                        />
                        <label className="form-check-label fw-semibold small" htmlFor={`confirmar-${pregunta.id}-${idSolicitud}`}>
                          Confirmo que hay una respuesta sustantiva a: {pregunta.texto}
                        </label>
                      </div>
                      <div className="small text-muted-aqua mt-1">
                        Sugerencia IA: {sugerencia?.respondida ? `posible respuesta: “${sugerencia.evidencia}”` : 'sin evidencia clara'}
                      </div>
                    </div>
                  );
                })}
                <p className="small">
                  Confirmadas manualmente: <strong>{totalConfirmadas}/7</strong> (se requieren al menos 5 para aprobar).
                </p>
                <label className="form-label" htmlFor={`revision-nota-${idSolicitud}`}>Observaciones de revision</label>
                <textarea
                  className="form-control"
                  id={`revision-nota-${idSolicitud}`}
                  rows={3}
                  maxLength={1000}
                  value={observaciones}
                  onChange={(evento) => setObservaciones(evento.target.value)}
                  placeholder="Fundamenta el visto bueno, devolucion o rechazo."
                />
                <div className="d-flex flex-wrap gap-2 mt-3">
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    onClick={() => revisar('aprobar')}
                    disabled={Boolean(procesando) || !analisis || totalConfirmadas < MIN_PREGUNTAS_RESPONDIDAS}
                  >
                    {procesando === 'aprobar' ? 'Aprobando...' : 'Aprobar para Jefatura'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => revisar('devolver')}
                    disabled={Boolean(procesando)}
                  >
                    Devolver al Evaluador
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => revisar('rechazar')}
                    disabled={Boolean(procesando)}
                  >
                    No continuar
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
