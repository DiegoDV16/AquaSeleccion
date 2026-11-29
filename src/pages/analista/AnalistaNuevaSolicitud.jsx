import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import PageHeader from '../../components/ui/PageHeader.jsx';
import TipoPostulacionBadge from '../../components/ui/TipoPostulacionBadge.jsx';
import { formatearFecha } from '../../mock/solicitudes.js';
import { crearSolicitud, listarCandidatosDisponibles, listarEvaluadores } from '../../services/solicitudesApi.js';

const FORMULARIO_INICIAL = {
  idCandidato: '',
  idEvaluador: '',
  prioridad: 'normal',
  observaciones: '',
};

export default function AnalistaNuevaSolicitud() {
  const [parametros] = useSearchParams();
  const [candidatos, setCandidatos] = useState([]);
  const [evaluadores, setEvaluadores] = useState([]);
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [creada, setCreada] = useState(null);

  useEffect(() => {
    let vigente = true;
    Promise.all([listarCandidatosDisponibles(), listarEvaluadores()]).then(([respuestaCandidatos, respuestaEvaluadores]) => {
      if (!vigente) return;
      if (!respuestaCandidatos?.ok || !respuestaEvaluadores?.ok) {
        setError(
          respuestaCandidatos?.mensaje
            ?? respuestaEvaluadores?.mensaje
            ?? 'No se pudieron cargar candidatos y evaluadores.',
        );
      } else {
        const lista = respuestaCandidatos.candidatos ?? [];
        setCandidatos(lista);
        setEvaluadores(respuestaEvaluadores.evaluadores ?? []);
        const candidato = lista.find((item) => String(item.id) === parametros.get('candidato'));
        if (candidato) {
          setFormulario((actual) => ({ ...actual, idCandidato: String(candidato.id) }));
        }
      }
      setCargando(false);
    });

    return () => {
      vigente = false;
    };
  }, [parametros]);

  const candidatoSeleccionado = useMemo(
    () => candidatos.find((item) => String(item.id) === formulario.idCandidato) ?? null,
    [candidatos, formulario.idCandidato],
  );
  const evaluadorSeleccionado = useMemo(
    () => evaluadores.find((item) => String(item.id) === formulario.idEvaluador) ?? null,
    [evaluadores, formulario.idEvaluador],
  );

  async function enviar(evento) {
    evento.preventDefault();
    if (guardando) return;
    if (!formulario.idCandidato || !formulario.idEvaluador) {
      setError('Selecciona el candidato y el evaluador responsable.');
      return;
    }

    setGuardando(true);
    setError('');
    const respuesta = await crearSolicitud({
      idCandidato: Number(formulario.idCandidato),
      idEvaluador: Number(formulario.idEvaluador),
      prioridad: formulario.prioridad,
      observaciones: formulario.observaciones.trim(),
    });
    setGuardando(false);

    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudo asignar la solicitud al Evaluador.');
      return;
    }

    setCreada({
      id: respuesta.idSolicitud,
      evaluador: evaluadorSeleccionado?.nombre ?? 'un Evaluador',
    });
    setCandidatos((actuales) => actuales.filter((item) => String(item.id) !== formulario.idCandidato));
    setFormulario(FORMULARIO_INICIAL);
  }

  return (
    <>
      <PageHeader
        etiqueta="Modulo Analista"
        titulo="Nueva solicitud de evaluacion"
        descripcion="Selecciona un postulante y asigna la solicitud a un Evaluador activo."
        acciones={
          <Link to="/analista/solicitudes" className="btn btn-soft btn-sm">
            <i className="bi bi-arrow-left me-1" aria-hidden="true" />
            Volver a solicitudes
          </Link>
        }
      />

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {creada && (
        <div className="alert alert-success d-flex flex-wrap align-items-center gap-2" role="status">
          <span>
            Solicitud SOL-{String(creada.id).padStart(4, '0')} asignada correctamente a {creada.evaluador}.
          </span>
          <Link to={`/analista/solicitudes/${creada.id}`} className="btn btn-aqua btn-sm ms-auto">
            Ver solicitud
          </Link>
        </div>
      )}

      {cargando ? (
        <div className="aqua-card">
          <div className="card-body text-center py-5">
            <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
            <p className="mb-0 small text-muted-aqua">Cargando candidatos y evaluadores...</p>
          </div>
        </div>
      ) : (
        <div className="row g-3 align-items-start">
          <div className="col-lg-8">
            <form className="aqua-card aqua-form" onSubmit={enviar}>
              <div className="card-header">
                <i className="bi bi-file-earmark-plus me-2" aria-hidden="true" />
                Datos de la solicitud
              </div>
              <div className="card-body">
                {candidatos.length === 0 ? (
                  <div className="alert alert-info mb-0">
                    No hay postulantes disponibles para una nueva solicitud.
                  </div>
                ) : (
                  <>
                    <div className="mb-3">
                      <label className="form-label" htmlFor="solicitud-candidato">Candidato</label>
                      <select
                        className="form-select"
                        id="solicitud-candidato"
                        value={formulario.idCandidato}
                        onChange={(evento) => setFormulario((actual) => ({ ...actual, idCandidato: evento.target.value }))}
                        required
                      >
                        <option value="">Selecciona un candidato disponible</option>
                        {candidatos.map((candidato) => (
                          <option key={candidato.id} value={candidato.id}>
                            {candidato.nombreCompleto} - {candidato.cargo}
                          </option>
                        ))}
                      </select>
                      <div className="form-text">No se muestran candidatos con otra solicitud activa.</div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label" htmlFor="solicitud-evaluador">Evaluador responsable</label>
                      <select
                        className="form-select"
                        id="solicitud-evaluador"
                        value={formulario.idEvaluador}
                        onChange={(evento) => setFormulario((actual) => ({ ...actual, idEvaluador: evento.target.value }))}
                        required
                      >
                        <option value="">Selecciona un Evaluador</option>
                        {evaluadores.map((evaluador) => (
                          <option key={evaluador.id} value={evaluador.id}>
                            {evaluador.nombre} - {evaluador.correo}
                          </option>
                        ))}
                      </select>
                      <div className="form-text">La solicitud quedara en la bandeja del profesional seleccionado.</div>
                    </div>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="solicitud-prioridad">Prioridad</label>
                        <select
                          className="form-select"
                          id="solicitud-prioridad"
                          value={formulario.prioridad}
                          onChange={(evento) => setFormulario((actual) => ({ ...actual, prioridad: evento.target.value }))}
                        >
                          <option value="baja">Baja</option>
                          <option value="normal">Normal</option>
                          <option value="alta">Alta</option>
                        </select>
                      </div>
                      <div className="col-12">
                        <label className="form-label" htmlFor="solicitud-observaciones">Observaciones (opcional)</label>
                        <textarea
                          className="form-control"
                          id="solicitud-observaciones"
                          rows={3}
                          maxLength={250}
                          value={formulario.observaciones}
                          onChange={(evento) => setFormulario((actual) => ({ ...actual, observaciones: evento.target.value }))}
                        />
                      </div>
                    </div>
                    <button type="submit" className="btn btn-aqua mt-3" disabled={guardando || evaluadores.length === 0}>
                      {guardando ? 'Enviando...' : 'Enviar solicitud al Evaluador'}
                    </button>
                    {evaluadores.length === 0 && (
                      <p className="form-text text-danger mt-2">No hay Evaluadores activos para asignar la solicitud.</p>
                    )}
                  </>
                )}
              </div>
            </form>
          </div>
          <div className="col-lg-4">
            <aside className="aqua-card">
              <div className="card-header">
                <i className="bi bi-card-checklist me-2" aria-hidden="true" />
                Resumen previo
              </div>
              <div className="card-body">
                {candidatoSeleccionado ? (
                  <>
                    <h2 className="h6">{candidatoSeleccionado.nombreCompleto}</h2>
                    <p className="small text-muted-aqua mb-3">{candidatoSeleccionado.correo}</p>
                    <div className="d-flex justify-content-between gap-2 border-bottom py-2">
                      <span>Cargo</span><strong className="text-end">{candidatoSeleccionado.cargo}</strong>
                    </div>
                    <div className="d-flex justify-content-between gap-2 border-bottom py-2">
                      <span>Familia</span><strong className="text-end">{candidatoSeleccionado.familiaCargo}</strong>
                    </div>
                    <div className="d-flex justify-content-between gap-2 border-bottom py-2">
                      <span>Origen</span><TipoPostulacionBadge tipo={candidatoSeleccionado.tipoPostulacion} />
                    </div>
                    <div className="d-flex justify-content-between gap-2 py-2">
                      <span>Postulacion</span><strong>{formatearFecha(candidatoSeleccionado.fechaPostulacion)}</strong>
                    </div>
                  </>
                ) : (
                  <p className="small text-muted-aqua">Selecciona un candidato para revisar sus datos.</p>
                )}
                <div className="mt-3 p-3 border rounded">
                  <small className="text-uppercase text-muted-aqua">Evaluador asignado</small>
                  <div className="fw-semibold mt-1">{evaluadorSeleccionado?.nombre ?? 'Aun sin seleccionar'}</div>
                  {evaluadorSeleccionado && <small className="text-muted-aqua">{evaluadorSeleccionado.correo}</small>}
                </div>
                <p className="form-text mt-3 mb-0">La asignacion queda registrada en el historial con el Analista que la envio.</p>
              </div>
            </aside>
          </div>
        </div>
      )}
    </>
  );
}
