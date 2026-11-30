import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import ConfirmacionModal from '../../components/ui/ConfirmacionModal.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import EstadoBadge from '../../components/ui/EstadoBadge.jsx';
import FichaPostulante from '../../components/ui/FichaPostulante.jsx';
import VisorCvModal from '../../components/ui/VisorCvModal.jsx';
import AsistenteEntrevista from '../../components/evaluaciones/AsistenteEntrevista.jsx';
import { PREGUNTAS_ENTREVISTA } from '../../components/evaluaciones/preguntasEntrevista.js';
import InvitacionMeet from '../../components/evaluaciones/InvitacionMeet.jsx';
import { useAuth } from '../../context/AuthContext.js';
import { formatearFecha } from '../../mock/solicitudes.js';
import { descargarCv } from '../../services/candidatosApi.js';
import { enviarSolicitudAJefatura, guardarEvaluacion, obtenerMiSolicitud } from '../../services/solicitudesApi.js';

const RESULTADOS = [
  { clave: 'apto', nombre: 'Apto' },
  { clave: 'no_apto', nombre: 'No Apto' },
  { clave: 'con_observaciones', nombre: 'Con observaciones' },
];

function fechaHoyLocal() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');

  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function codigoSolicitud(valor) {
  const texto = String(valor ?? '').trim();

  return /^\d+$/.test(texto) ? `SOL-${texto.padStart(4, '0')}` : texto || 'SOL';
}

const FORMULARIO_INICIAL = {
  fechaEvaluacion: '',
  resultado: '',
  observaciones: '',
  cargoActual: '',
  comentarioEntrevista: '',
};

/**
 * EvaluadorEvaluar
 * Formulario de evaluación psicolaboral conectado a MySQL. Permite guardar un
 * borrador (estado en proceso) o finalizar la evaluación.
 */
export default function EvaluadorEvaluar() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { usuario } = useAuth();

  const [solicitud, setSolicitud] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [recarga, setRecarga] = useState(0);
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [confirmacion, setConfirmacion] = useState(null);
  const [cvVisible, setCvVisible] = useState(false);
  const [transcripcionPreparada, setTranscripcionPreparada] = useState(null);
  const [sugerenciasAbiertas, setSugerenciasAbiertas] = useState(false);
  const transcripcionLista = Boolean(
    transcripcionPreparada?.hablante
    && transcripcionPreparada.transcripcion?.trim().length >= 30,
  );

  const cargarSolicitud = useCallback(async () => {
    setCargando(true);
    setError('');
    setTranscripcionPreparada(null);

    const datos = await obtenerMiSolicitud(id);

    if (!datos?.ok) {
      setError(datos?.mensaje ?? 'No se pudo obtener la solicitud.');
      setSolicitud(null);
    } else {
      const actual = datos.solicitud;
      setSolicitud(actual);
      setFormulario({
        fechaEvaluacion: actual.evaluacion?.fechaEvaluacion ?? fechaHoyLocal(),
        resultado: actual.evaluacion?.resultado ?? '',
        observaciones: actual.evaluacion?.observacion ?? '',
        cargoActual: actual.evaluacion?.cargoActual || actual.candidato?.cargo || '',
        comentarioEntrevista: actual.evaluacion?.comentarioEntrevista ?? '',
      });
    }

    setCargando(false);
  }, [id]);

  useEffect(() => {
    cargarSolicitud();
  }, [cargarSolicitud, recarga]);

  useEffect(() => {
    setSugerenciasAbiertas(false);
  }, [id]);

  const soloLectura = [
    'finalizada',
    'pendiente_analista',
    'aprobada_evaluador',
    'pendiente_jefatura',
    'seleccionado',
    'rechazado',
    'rechazada_analista',
  ].includes(solicitud?.estado);
  const aprobadaPorAnalista = solicitud?.estado === 'aprobada_evaluador';
  const codigo = codigoSolicitud(id);

  const resultadoNombre = useMemo(
    () => RESULTADOS.find((item) => item.clave === formulario.resultado)?.nombre ?? '-',
    [formulario.resultado],
  );

  function actualizarCampo(evento) {
    const { name, value } = evento.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
    setErrores((actual) => ({ ...actual, [name]: undefined }));
    setErrorAccion('');
  }

  function validar(finalizar) {
    const nuevosErrores = {};

    if (formulario.observaciones.length > 250) {
      nuevosErrores.observaciones = 'Maximo 250 caracteres.';
    }

    if (finalizar) {
      if (!transcripcionLista) {
        nuevosErrores.observaciones = 'Transcribe el audio, selecciona la voz del postulante y revisa el texto antes de enviarlo.';
      }

      if (!formulario.resultado) {
        nuevosErrores.resultado = 'Selecciona el resultado de la evaluacion.';
      }

      if (formulario.observaciones.trim().length < 20) {
        nuevosErrores.observaciones = 'Detalla las observaciones (minimo 20 caracteres).';
      }
    }

    setErrores(nuevosErrores);

    return Object.keys(nuevosErrores).length === 0;
  }

  async function guardar(accion) {
    if (guardando || soloLectura) return;

    const finalizar = accion === 'finalizar';

    if (!validar(finalizar)) {
      if (finalizar && !transcripcionLista) {
        setErrorAccion('Transcribe el audio, selecciona la voz del postulante y revisa el texto antes de enviarlo.');
      }
      return;
    }

    setGuardando(true);
    setErrorAccion('');

    const datos = await guardarEvaluacion({
      idSolicitud: id,
      accion,
      resultado: formulario.resultado,
      observaciones: formulario.observaciones,
      cargoActual: formulario.cargoActual,
      comentarioEntrevista: formulario.comentarioEntrevista,
      ...(finalizar ? {
        hablante: transcripcionPreparada.hablante,
        transcripcion: transcripcionPreparada.transcripcion,
      } : {}),
    });

    setGuardando(false);

    if (!datos?.ok) {
      setErrorAccion(datos?.mensaje ?? 'No fue posible guardar la evaluacion.');
      return;
    }

    const fechaServidor = datos.fechaEvaluacion ?? formulario.fechaEvaluacion;

    setFormulario((actual) => ({ ...actual, fechaEvaluacion: fechaServidor }));

    setSolicitud((actual) => ({
      ...actual,
      estado: datos.estado,
      evaluacion: {
        ...(actual?.evaluacion ?? {}),
        id: datos.idEvaluacion,
        resultado: finalizar ? datos.resultado : actual?.evaluacion?.resultado ?? null,
        fechaEvaluacion: fechaServidor,
        observacion: formulario.observaciones,
        cargoActual: formulario.cargoActual,
        comentarioEntrevista: formulario.comentarioEntrevista,
      },
    }));

    setConfirmacion({ accion, estado: datos.estado, resultado: datos.resultado });
  }

  async function enviarAJefatura() {
    if (guardando || !aprobadaPorAnalista) return;
    setGuardando(true);
    setErrorAccion('');
    const respuesta = await enviarSolicitudAJefatura(id);
    setGuardando(false);

    if (!respuesta?.ok) {
      setErrorAccion(respuesta?.mensaje ?? 'No se pudo enviar la solicitud a Jefatura.');
      return;
    }

    setSolicitud((actual) => ({ ...actual, estado: respuesta.estado }));
    setConfirmacion({ accion: 'enviar_jefatura', estado: respuesta.estado });
  }

  async function descargarCurriculum() {
    if (!solicitud?.candidato?.id) return;

    const resultado = await descargarCv(solicitud.candidato.id);

    if (!resultado.ok) {
      setErrorAccion(resultado.mensaje ?? 'No se pudo descargar el curriculum.');
      return;
    }

    const objetoUrl = URL.createObjectURL(resultado.blob);
    const enlace = document.createElement('a');
    enlace.href = objetoUrl;
    enlace.download = resultado.nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(objetoUrl);
  }

  if (cargando) {
    return (
      <>
        <PageHeader etiqueta={`Módulo Evaluador \u00b7 ${codigo}`} titulo="Evaluación psicológica" />
        <div className="aqua-card">
          <div className="card-body text-center py-5 text-muted-aqua">
            <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
            <p className="mb-0 small">Cargando la solicitud...</p>
          </div>
        </div>
      </>
    );
  }

  if (error || !solicitud) {
    return (
      <>
        <PageHeader etiqueta="Modulo Evaluador" titulo="Solicitud no disponible" />
        <div className="aqua-card">
          <div className="card-body text-center py-5">
            <i className="bi bi-question-circle fs-1 text-muted-aqua d-block mb-3" aria-hidden="true" />
            <p className="mb-1 fw-semibold">No se pudo abrir la solicitud {codigo}</p>
            <p className="text-muted-aqua small mb-3">{error || 'La solicitud indicada no existe.'}</p>
            <div className="d-flex justify-content-center gap-2">
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setRecarga((valor) => valor + 1)}>
                <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
                Reintentar
              </button>
              <Link to="/evaluador/mis-solicitudes" className="btn btn-aqua btn-sm">
                Volver a mis solicitudes
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  const candidato = solicitud.candidato;
  const cargo = candidato?.cargo ?? '-';
  const familia = candidato?.familiaCargo ?? '-';

  return (
    <>
      <PageHeader
        etiqueta={`Modulo Evaluador · ${codigo}`}
        titulo={`Evaluación psicológica · ${candidato?.nombreCompleto ?? 'Postulante'}`}
        descripcion={`Cargo evaluado: ${familia} / ${cargo} · Asignada el ${formatearFecha(solicitud.fechaAsignacion)}`}
        acciones={
          <>
            <EstadoBadge estado={solicitud.estado} />
            <Link to="/evaluador/mis-solicitudes" className="btn btn-soft btn-sm">
              <i className="bi bi-arrow-left me-1" aria-hidden="true" />
              Volver
            </Link>
          </>
        }
      />

      <div className="row g-3">
        <div className="col-lg-4">
          <FichaPostulante
            candidato={candidato}
            onCvPreview={() => setCvVisible(true)}
            onCvDownload={descargarCurriculum}
          />
        </div>

        <div className="col-lg-8">
          <form
            className="aqua-form evaluacion-formulario"
            onSubmit={(evento) => {
              evento.preventDefault();
              guardar('finalizar');
            }}
            noValidate
          >
            <div className="aqua-card evaluacion-principal">
              <div className="card-header">
                <i className="bi bi-clipboard2-pulse me-2" aria-hidden="true" />
                Formulario de evaluación
                <span className="evaluador-nombre float-end" style={{ fontSize: '0.76rem' }}>
                  Evaluador: {usuario?.nombre ?? '-'}
                </span>
              </div>
              <div className="card-body">
                {soloLectura && (
                  <div className="alert alert-info d-flex align-items-center gap-2" role="alert">
                    <i className="bi bi-lock" aria-hidden="true" />
                    <span className="small">
                      {aprobadaPorAnalista
                        ? 'Esta solicitud antigua fue aprobada por el Analista y puede remitirse a Jefatura.'
                        : solicitud.estado === 'pendiente_jefatura'
                          ? 'La evaluación fue enviada directamente a Jefatura. Los cambios quedan bloqueados.'
                          : 'La evaluación fue enviada a revisión. Los cambios quedan bloqueados.'}
                    </span>
                  </div>
                )}

                {errorAccion && (
                  <div className="alert alert-danger d-flex align-items-center gap-2" role="alert">
                    <i className="bi bi-exclamation-circle" aria-hidden="true" />
                    <span className="small">{errorAccion}</span>
                  </div>
                )}

                <section className="evaluador-form-section">
                  <div className="evaluador-form-section-head">
                    <span className="evaluador-form-section-icon">
                      <i className="bi bi-clipboard2-data" aria-hidden="true" />
                    </span>
                    <div>
                      <h6>Datos de la evaluación</h6>
                      <p>La fecha se registra automáticamente desde el sistema.</p>
                    </div>
                  </div>

                  <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label" htmlFor="fechaEvaluacion">
                      Fecha de evaluación
                    </label>
                    <input
                      type="date"
                      className="form-control bg-light"
                      id="fechaEvaluacion"
                      name="fechaEvaluacion"
                      value={formulario.fechaEvaluacion}
                      readOnly
                      aria-readonly="true"
                      title="Fecha del sistema, no editable"
                    />
                    <div className="form-text">Fecha automática del sistema.</div>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label" htmlFor="resultado">
                      Resultado <span className="text-danger">*</span>
                    </label>
                    <select
                      className={`form-select ${errores.resultado ? 'is-invalid' : ''}`}
                      id="resultado"
                      name="resultado"
                      value={formulario.resultado}
                      onChange={actualizarCampo}
                      disabled={soloLectura}
                      required
                    >
                      <option value="">Seleccione un resultado</option>
                      {RESULTADOS.map((item) => (
                        <option key={item.clave} value={item.clave}>
                          {item.nombre}
                        </option>
                      ))}
                    </select>
                    {errores.resultado && <div className="invalid-feedback">{errores.resultado}</div>}
                  </div>

                  <div className="col-md-4">
                    <label className="form-label" htmlFor="estadoProceso">
                      Estado del proceso
                    </label>
                    <select
                      className="form-select bg-light"
                      id="estadoProceso"
                      value={solicitud.estado}
                      disabled
                    >
                      <option value="pendiente">Pendiente</option>
                      <option value="en_proceso">En proceso</option>
                      <option value="pendiente_analista">Revision de Analista</option>
                      <option value="devuelta_evaluador">Devuelta al Evaluador</option>
                      <option value="aprobada_evaluador">Aprobada por Analista</option>
                      <option value="pendiente_jefatura">Pendiente de Jefatura</option>
                      <option value="seleccionado">Aceptado por Jefatura</option>
                      <option value="rechazado">Rechazado por Jefatura</option>
                      <option value="rechazada_analista">No continua</option>
                      <option value="finalizada">Finalizada</option>
                    </select>
                  </div>
                  </div>
                </section>

                <section className="evaluador-form-section mt-3">
                  <div className="evaluador-form-section-head">
                    <span className="evaluador-form-section-icon">
                      <i className="bi bi-chat-square-text" aria-hidden="true" />
                    </span>
                    <div>
                      <h6>Observaciones psicolaborales</h6>
                      <p>Describe hallazgos, ajuste al cargo y recomendaciones.</p>
                    </div>
                  </div>

                  <div className="mb-0">
                  <label className="form-label" htmlFor="observaciones">
                    Observaciones psicolaborales <span className="text-danger">*</span>
                  </label>
                  <textarea
                    className={`form-control ${errores.observaciones ? 'is-invalid' : ''}`}
                    id="observaciones"
                    name="observaciones"
                    rows={6}
                    maxLength={250}
                    value={formulario.observaciones}
                    onChange={actualizarCampo}
                    disabled={soloLectura}
                    placeholder="Describe los hallazgos de la evaluación: perfil de competencias, ajuste al cargo, recomendaciones y plan de seguimiento."
                    required
                  />
                  {errores.observaciones ? (
                    <div className="invalid-feedback">{errores.observaciones}</div>
                  ) : (
                    <div className="form-text">
                      {formulario.observaciones.trim().length}/250 caracteres · mínimo 20 para finalizar.
                    </div>
                  )}
                </div>
                </section>

                <section className="evaluador-form-section evaluador-form-section-optional mt-3">
                  <div className="evaluador-form-section-head">
                    <span className="evaluador-form-section-icon">
                      <i className="bi bi-chat-left-text" aria-hidden="true" />
                    </span>
                    <div>
                      <h6>
                        Antecedentes de entrevista
                        <span className="badge rounded-pill bg-tint-info ms-2">Opcional</span>
                      </h6>
                      <p>Información cualitativa que complementa la evaluación. No es una batería de tests.</p>
                    </div>
                  </div>

                  <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="cargoActual">
                      Cargo actual o de referencia
                    </label>
                    <input
                      type="text"
                      className="form-control bg-light"
                      id="cargoActual"
                      name="cargoActual"
                      value={formulario.cargoActual || (cargo !== '-' ? cargo : '')}
                      readOnly
                      aria-readonly="true"
                      title="Cargo de referencia, no editable"
                    />
                    <div className="form-text">Se toma del cargo evaluado.</div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="comentarioEntrevista">
                      Comentario de entrevista
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="comentarioEntrevista"
                      name="comentarioEntrevista"
                      maxLength={250}
                      value={formulario.comentarioEntrevista}
                      onChange={actualizarCampo}
                      disabled={soloLectura}
                      placeholder="Impresiones del evaluador"
                    />
                  </div>
                </div>
                </section>

                <section className="evaluador-sugerencias mt-3">
                  <button
                    type="button"
                    className="evaluador-sugerencias-toggle"
                    aria-expanded={sugerenciasAbiertas}
                    aria-controls={`evaluador-sugerencias-panel-${id}`}
                    onClick={() => setSugerenciasAbiertas((abiertas) => !abiertas)}
                  >
                    <span className="d-flex align-items-center gap-2">
                      <i className="bi bi-lightbulb" aria-hidden="true" />
                      Sugerencias
                    </span>
                    <i
                      className={`bi bi-chevron-down evaluador-sugerencias-chevron ${sugerenciasAbiertas ? 'is-open' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    id={`evaluador-sugerencias-panel-${id}`}
                    className={`evaluador-sugerencias-panel ${sugerenciasAbiertas ? 'is-open' : ''}`}
                    aria-hidden={!sugerenciasAbiertas}
                  >
                    <div className="evaluador-sugerencias-panel-inner">
                    <ol className="small mb-2">
                      {PREGUNTAS_ENTREVISTA.map((pregunta) => <li key={pregunta.id}>{pregunta.texto}</li>)}
                    </ol>
                    <p className="form-text mb-0">
                      Procura incluir evidencia de al menos 5 de las 7 preguntas antes de enviar la evaluacion a Jefatura.
                    </p>
                    </div>
                  </div>
                </section>

                <InvitacionMeet
                  idSolicitud={id}
                  correoPostulante={candidato?.correo}
                  deshabilitado={soloLectura}
                />

                <div className="evaluador-apartado-entrevista">
                  <AsistenteEntrevista
                    idSolicitud={id}
                    deshabilitado={soloLectura}
                    onTranscripcionPreparada={setTranscripcionPreparada}
                  />
                </div>
              </div>

              <div className="card-footer evaluacion-acciones-bar d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
                <p className="text-muted-aqua small mb-0">
                  <i className="bi bi-info-circle me-1" aria-hidden="true" />
                  {soloLectura
                    ? aprobadaPorAnalista
                      ? 'Esta solicitud antigua fue aprobada por el Analista y puede remitirse a Jefatura.'
                      : 'La evaluación se envió directamente a Jefatura y no admite cambios.'
                    : 'Puedes guardar un borrador y continuar después.'}
                </p>
                <div className="d-flex flex-column flex-sm-row flex-wrap gap-2">
                  {aprobadaPorAnalista && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm px-3 text-nowrap"
                      onClick={enviarAJefatura}
                      disabled={guardando}
                    >
                      {guardando ? 'Enviando...' : 'Enviar solicitud a Jefatura'}
                    </button>
                  )}
                  {!soloLectura && (
                    <>
                      <button type="submit" className="btn btn-aqua btn-sm px-3 text-nowrap" disabled={guardando}>
                        {guardando ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-1" aria-hidden="true" />
                            Guardando...
                          </>
                        ) : (
                          <>
                            <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                            Enviar a Jefatura
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm px-3 text-nowrap"
                        onClick={() => guardar('borrador')}
                        disabled={guardando}
                      >
                        <i className="bi bi-save me-1" aria-hidden="true" />
                        Guardar borrador
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      <VisorCvModal candidato={candidato} visible={cvVisible} onCerrar={() => setCvVisible(false)} />

      {confirmacion && (
        <ConfirmacionModal
          visible
          titulo={
            confirmacion.accion === 'finalizar'
              ? 'Solicitud enviada a Jefatura'
              : confirmacion.accion === 'enviar_jefatura'
                ? 'Solicitud enviada a Jefatura'
                : 'Borrador guardado'
          }
          acciones={
            confirmacion.accion !== 'borrador'
              ? [{
                  etiqueta: 'Volver a mis solicitudes',
                  variante: 'btn-aqua',
                  onClick: () => {
                    setConfirmacion(null);
                    navegar('/evaluador/mis-solicitudes');
                  },
                }]
              : [
                  {
                    etiqueta: 'Seguir editando',
                    onClick: () => setConfirmacion(null),
                  },
                  {
                    etiqueta: 'Volver a mis solicitudes',
                    variante: 'btn-aqua',
                    onClick: () => {
                      setConfirmacion(null);
                      navegar('/evaluador/mis-solicitudes');
                    },
                  },
                ]
          }
        >
          La solicitud <strong>{codigo}</strong> quedó en estado{' '}
          <strong>
            {confirmacion.estado === 'pendiente_jefatura'
              ? 'Pendiente de decision de Jefatura'
              : confirmacion.estado === 'pendiente_analista'
                ? 'Pendiente de revision del Analista (solicitud antigua)'
                : 'En proceso'}
          </strong>
          {confirmacion.accion === 'finalizar' && (
            <>
              {' '}
              con resultado <strong>{resultadoNombre}</strong>
            </>
          )}
          .
        </ConfirmacionModal>
      )}
    </>
  );
}
