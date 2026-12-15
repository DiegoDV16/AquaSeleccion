import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  crearReservaMeet,
  enviarInvitacionMeet,
  iniciarConexionGoogle,
  obtenerEstadoGoogle,
  obtenerReservaMeet,
} from '../../services/googleMeetApi.js';

export default function InvitacionMeet({ idSolicitud, correoPostulante, deshabilitado = false }) {
  const [parametros, setParametros] = useSearchParams();
  const [estado, setEstado] = useState({ conectado: false, correo: null });
  const [enlaceMeet, setEnlaceMeet] = useState('');
  const [fechaReserva, setFechaReserva] = useState('');
  const [horaReserva, setHoraReserva] = useState('10:00');
  const [reserva, setReserva] = useState(null);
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

  useEffect(() => {
    let vigente = true;
    obtenerReservaMeet(idSolicitud).then((respuesta) => {
      if (!vigente || !respuesta?.ok || !respuesta.reserva) return;
      setReserva(respuesta.reserva);
      if (respuesta.reserva.fechaEntrevista) setFechaReserva(respuesta.reserva.fechaEntrevista);
      if (respuesta.reserva.horaEntrevista) setHoraReserva(String(respuesta.reserva.horaEntrevista).slice(0, 5));
      if (respuesta.reserva.urlMeet) setEnlaceMeet(respuesta.reserva.urlMeet);
    });

    return () => {
      vigente = false;
    };
  }, [idSolicitud]);

  async function reservarMeet() {
    if (!estado.conectado || !fechaReserva || !horaReserva || procesando || deshabilitado) return;
    setProcesando('reserva');
    setError('');
    setMensaje('');

    const respuesta = await crearReservaMeet({
      idSolicitud,
      fecha: fechaReserva,
      hora: horaReserva,
    });

    setProcesando('');
    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudo crear la reunion en Google Calendar.');
      return;
    }

    setReserva(respuesta.reserva);
    if (respuesta.reserva?.urlMeet) setEnlaceMeet(respuesta.reserva.urlMeet);
    setMensaje(respuesta.mensaje);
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
          <p>Reserva una reunion en Calendar o envia al postulante un enlace de Meet.</p>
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
      <div className="evaluador-reserva-meet border rounded-3 p-3 mb-3">
        <h6 className="mb-1">
          <i className="bi bi-calendar-plus me-1" aria-hidden="true" />
          Reserva automatica en Calendar
        </h6>
        <p className="small text-muted-aqua mb-2">
          Crea el evento con enlace de Google Meet e invita al postulante y al Evaluador.
        </p>
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label" htmlFor={`fecha-meet-${idSolicitud}`}>Fecha</label>
            <input
              type="date"
              className="form-control"
              id={`fecha-meet-${idSolicitud}`}
              value={fechaReserva}
              onChange={(evento) => setFechaReserva(evento.target.value)}
              disabled={deshabilitado || Boolean(procesando)}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label" htmlFor={`hora-meet-${idSolicitud}`}>Hora</label>
            <input
              type="time"
              className="form-control"
              id={`hora-meet-${idSolicitud}`}
              value={horaReserva}
              onChange={(evento) => setHoraReserva(evento.target.value)}
              disabled={deshabilitado || Boolean(procesando)}
            />
          </div>
          <div className="col-md-6">
            <button
              type="button"
              className="btn btn-aqua btn-sm"
              onClick={reservarMeet}
              disabled={!estado.conectado || !fechaReserva || !horaReserva || deshabilitado || Boolean(procesando)}
            >
              {procesando === 'reserva'
                ? 'Creando reunion...'
                : reserva?.idEventoGoogle
                  ? 'Reprogramar Meet'
                  : 'Crear Meet y enviar invitacion'}
            </button>
          </div>
        </div>
        {reserva?.urlMeet && (
          <div className="small mt-2">
            Reunion reservada:
            {' '}
            <a href={reserva.urlMeet} target="_blank" rel="noreferrer">{reserva.urlMeet}</a>
          </div>
        )}
      </div>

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
        Tambien puedes enviar un enlace de Meet existente desde la cuenta conectada. La reserva automatica crea el Meet e invita al postulante.
      </div>
    </section>
  );
}
