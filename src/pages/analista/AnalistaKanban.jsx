import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import PageHeader from '../../components/ui/PageHeader.jsx';
import EstadoBadge from '../../components/ui/EstadoBadge.jsx';
import { formatearFecha } from '../../mock/solicitudes.js';
import { listarSolicitudes } from '../../services/solicitudesApi.js';

const COLUMNAS = [
  { clave: 'pendiente', titulo: 'Pendiente', estados: ['pendiente', 'pendiente_analista'] },
  {
    clave: 'proceso',
    titulo: 'En proceso',
    estados: ['en_proceso', 'devuelta_evaluador', 'aprobada_evaluador', 'pendiente_jefatura'],
  },
  { clave: 'finalizada', titulo: 'Finalizada', estados: ['finalizada', 'seleccionado', 'rechazado'] },
];

export default function AnalistaKanban() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    const respuesta = await listarSolicitudes();
    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudieron cargar las solicitudes.');
      setSolicitudes([]);
    } else {
      setSolicitudes(respuesta.solicitudes ?? []);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const columnas = useMemo(() => COLUMNAS.map((columna) => ({
    ...columna,
    solicitudes: solicitudes.filter((solicitud) => columna.estados.includes(solicitud.estado)),
  })), [solicitudes]);

  return (
    <>
      <PageHeader
        etiqueta="Modulo Analista"
        titulo="Tablero Kanban"
        descripcion="Visualiza el avance de las solicitudes por estado y abre cada caso para gestionarlo."
        acciones={
          <button type="button" className="btn btn-soft btn-sm" onClick={cargar}>
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />Actualizar
          </button>
        }
      />

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      {cargando ? (
        <div className="text-center py-5 text-muted-aqua">
          <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
          <p className="mb-0">Cargando tablero...</p>
        </div>
      ) : (
        <div className="row g-3">
          {columnas.map((columna) => (
            <div className="col-lg-4" key={columna.clave}>
              <section className="aqua-card h-100">
                <div className="card-header d-flex justify-content-between align-items-center">
                  <strong>{columna.titulo}</strong>
                  <span className="badge bg-tint-info">{columna.solicitudes.length}</span>
                </div>
                <div className="card-body d-flex flex-column gap-2">
                  {columna.solicitudes.length === 0 ? (
                    <p className="small text-muted-aqua mb-0">Sin solicitudes en esta etapa.</p>
                  ) : columna.solicitudes.map((solicitud) => (
                    <Link
                      key={solicitud.id}
                      to={`/analista/solicitudes/${solicitud.id}`}
                      className="border rounded-3 p-3 text-decoration-none text-reset bg-white"
                    >
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <strong className="small">SOL-{String(solicitud.id).padStart(4, '0')}</strong>
                        <EstadoBadge estado={solicitud.estado} />
                      </div>
                      <div className="small mt-2">
                        {solicitud.candidato?.nombreCompleto ?? 'Candidato'}
                      </div>
                      <div className="small text-muted-aqua">{solicitud.candidato?.cargo ?? 'Sin cargo'}</div>
                      <div className="small text-muted-aqua mt-1">
                        Evaluador: {solicitud.evaluador?.nombre ?? 'Sin asignar'}
                      </div>
                      <div className="small text-muted-aqua">
                        {formatearFecha(solicitud.fechaSolicitud)}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
