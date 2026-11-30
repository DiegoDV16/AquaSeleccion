import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  enviarInvitacionMeet,
  iniciarConexionGoogle,
  obtenerEstadoGoogle,
} from '../../services/googleMeetApi.js';

export default function InvitacionMeet({ idSolicitud, correoPostulante, deshabilitado = false }) {
  const [parametros, setParametros] = useSearchParams();
  const [estado, setEstado] = useState({ conectado: false, correo: null });
  const [enlaceMeet, setEnlaceMeet] = useState('');
  const [procesando, setProcesando] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    let vigente = true;
    obtenerEstadoGoogle().then((respuesta) => {
      if (!vigente) return;
      if (!respuesta?.ok) {
        setError(respuesta?.mensaje ?? 'No se pudo consultar la cuenta de Google.');
      } else {
        setEstado({ conectado: respuesta.conectado, correo: respuesta.correo });
      }
    });

    const resultadoGoogle = parametros.get('google');
    if (resultadoGoogle === 'conectado') {
      setMensaje('Cuenta profesional de Google conectada.');
      setParametros((actuales) => {
        const nuevos = new URLSearchParams(actuales);
        nuevos.delete('google');
        return nuevos;
      }, { replace: true });
    } else if (resultadoGoogle === 'error') {
      setError('No se pudo conectar la cuenta de Google. Revisa la configuracion OAuth e intentalo otra vez.');
      setParametros((actuales) => {
        const nuevos = new URLSearchParams(actuales);
        nuevos.delete('google');
        return nuevos;
      }, { replace: true });
    }

    return () => {
      vigente = false;
    };
  }, [parametros, setParametros]);

  async function conectarGoogle() {
    setProcesando('conexion');
    setError('');
    const respuesta = await iniciarConexionGoogle(idSolicitud);
    setProcesando('');
    if (!respuesta?.ok || !respuesta.url) {
      setError(respuesta?.mensaje ?? 'No se pudo iniciar la conexion con Google.');
      return;
    }
    window.location.assign(respuesta.url);
  }

  async function enviar() {
    if (!estado.conectado || !enlaceMeet.trim() || procesando || deshabilitado) return;
    setProcesando('envio');
    setError('');
    setMensaje('');
    const respuesta = await enviarInvitacionMeet({
      idSolicitud,
      enlaceMeet: enlaceMeet.trim(),
    });
    setProcesando('');
    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudo enviar la invitacion.');
      return;
    }
    setMensaje(respuesta.mensaje);
  }

  return (
    <section className="evaluador-form-section mt-3" aria-labelledby="invitacion-meet-titulo">
      <div className="evaluador-form-section-head">
        <span className="evaluador-form-section-icon">
          <i className="bi bi-camera-video" aria-hidden="true" />
        </span>
        <div>
          <h6 id="invitacion-meet-titulo">Invitacion a Google Meet</h6>
          <p>Envia al correo del postulante el enlace de reunion que generaste en Google Meet.</p>
        </div>
      </div>

      {error && <div className="alert alert-danger small" role="alert">{error}</div>}
      {mensaje && <div className="alert alert-success small" role="status">{mensaje}</div>}
      <p className="small mb-2">
        Destinatario: <strong>{correoPostulante || 'Sin correo registrado'}</strong>
      </p>
      <p className="small mb-3">
        {estado.conectado
          ? <>Cuenta conectada: <strong>{estado.correo}</strong></>
          : 'Conecta la cuenta Google desde la que enviarás la invitacion.'}
      </p>
      <div className="row g-2 align-items-end">
        <div className="col-md-8">
          <label className="form-label" htmlFor={`enlace-meet-${idSolicitud}`}>Enlace de Meet</label>
          <input
            type="url"
            className="form-control"
            id={`enlace-meet-${idSolicitud}`}
            value={enlaceMeet}
            onChange={(evento) => setEnlaceMeet(evento.target.value)}
            placeholder="https://meet.google.com/xxx-yyyy-zzz"
            disabled={deshabilitado || Boolean(procesando)}
          />
        </div>
        <div className="col-md-4 d-flex gap-2">
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={conectarGoogle}
            disabled={deshabilitado || Boolean(procesando)}
          >
            {procesando === 'conexion' ? 'Conectando...' : estado.conectado ? 'Reconectar Google' : 'Conectar Google'}
          </button>
          <button
            type="button"
            className="btn btn-aqua btn-sm"
            onClick={enviar}
            disabled={!estado.conectado || !correoPostulante || !enlaceMeet.trim() || deshabilitado || Boolean(procesando)}
          >
            {procesando === 'envio' ? 'Enviando...' : 'Enviar invitacion'}
          </button>
        </div>
      </div>
      <div className="form-text mt-2">
        El correo se envia desde la cuenta Google conectada; las respuestas llegaran a esa cuenta. No crea una reunion por si sola.
      </div>
    </section>
  );
}
