import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { listarOfertasPublicas } from '../../services/ofertasApi.js';

function formatearMonto(valor) {
  if (valor === null || valor === undefined) return 'No informado';
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(Number(valor));
}

export default function Ofertas() {
  const [ofertas, setOfertas] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [modalidad, setModalidad] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError('');

    listarOfertasPublicas({ q: busqueda, modalidad, ubicacion })
      .then((respuesta) => {
        if (!vigente) return;
        if (!respuesta?.ok) {
          setError(respuesta?.mensaje ?? 'No fue posible cargar las ofertas.');
          setOfertas([]);
          return;
        }
        setOfertas(respuesta.ofertas ?? []);
      })
      .catch(() => {
        if (vigente) setError('No fue posible cargar las ofertas.');
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, [busqueda, modalidad, ubicacion]);

  return (
    <div className="public-page d-flex flex-column min-vh-100">
      <header className="public-header">
        <div className="container">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <Link to="/ofertas" className="public-brand text-decoration-none">
              <span className="aqua-logo-box" aria-hidden="true">
                <img src="/ImagenRedes_Aqua.webp" alt="" className="aqua-logo-img" />
              </span>
              <div>
                <span className="public-brand-title">AquaChile</span>
                <span className="public-brand-subtitle">Oportunidades laborales</span>
              </div>
            </Link>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <Link to="/postular" className="btn btn-soft btn-sm public-login-link">Postular</Link>
              <Link to="/login" className="btn btn-soft btn-sm public-login-link">Acceso funcionarios</Link>
            </div>
          </div>
        </div>
      </header>

      <main className="public-main flex-grow-1 py-4 py-lg-5">
        <div className="container">
          <section className="public-hero mb-4">
            <span className="public-hero-badge">
              <i className="bi bi-briefcase" aria-hidden="true" />
              Ofertas vigentes
            </span>
            <h1>Encuentra tu próxima oportunidad en AquaChile</h1>
            <p className="public-hero-lead">
              Revisa nuestras vacantes, conoce el detalle de cada cargo y postula en línea con tu currículum.
            </p>
          </section>

          <div className="aqua-card mb-4">
            <div className="card-body">
              <div className="row g-2 align-items-end">
                <div className="col-lg-5">
                  <label className="form-label" htmlFor="buscar-ofertas">Buscar oferta</label>
                  <input
                    id="buscar-ofertas"
                    type="search"
                    className="form-control"
                    placeholder="Cargo, familia, ubicación o palabra clave"
                    value={busqueda}
                    onChange={(evento) => setBusqueda(evento.target.value)}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label" htmlFor="modalidad-ofertas">Modalidad</label>
                  <select
                    id="modalidad-ofertas"
                    className="form-select"
                    value={modalidad}
                    onChange={(evento) => setModalidad(evento.target.value)}
                  >
                    <option value="">Todas</option>
                    <option value="presencial">Presencial</option>
                    <option value="híbrida">Híbrida</option>
                    <option value="remota">Remota</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label" htmlFor="ubicacion-ofertas">Ubicación</label>
                  <input
                    id="ubicacion-ofertas"
                    type="search"
                    className="form-control"
                    placeholder="Puerto Montt, Calbuco..."
                    value={ubicacion}
                    onChange={(evento) => setUbicacion(evento.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {error && <div className="alert alert-danger" role="alert">{error}</div>}

          {cargando ? (
            <div className="text-center py-5 text-muted-aqua">
              <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
              <p className="mb-0">Cargando ofertas...</p>
            </div>
          ) : ofertas.length === 0 ? (
            <div className="alert alert-info" role="status">
              No hay ofertas publicadas que coincidan con los filtros seleccionados.
            </div>
          ) : (
            <div className="row g-4">
              {ofertas.map((oferta) => (
                <div className="col-12" key={oferta.id}>
                  <article className="aqua-card h-100">
                    <div className="card-body">
                      <div className="d-flex flex-column flex-lg-row justify-content-between gap-3">
                        <div>
                          <span className="public-eyebrow">{oferta.codigo} · {oferta.familiaCargo}</span>
                          <h2 className="h4 mb-1">{oferta.titulo}</h2>
                          <p className="text-muted-aqua mb-2">
                            <i className="bi bi-geo-alt me-1" aria-hidden="true" />{oferta.ubicacion}
                            <span className="mx-2">·</span>
                            <i className="bi bi-briefcase me-1" aria-hidden="true" />{oferta.cargo}
                            <span className="mx-2">·</span>
                            <i className="bi bi-laptop me-1" aria-hidden="true" />{oferta.modalidad}
                          </p>
                          <p className="mb-3">{oferta.descripcion}</p>
                        </div>
                        <div className="text-lg-end">
                          <span className="badge bg-tint-success mb-2">{oferta.vacantes} {oferta.vacantes === 1 ? 'vacante' : 'vacantes'}</span>
                          <div className="small text-muted-aqua">
                            {oferta.fechaCierre ? `Cierre: ${oferta.fechaCierre}` : 'Sin fecha de cierre'}
                          </div>
                          <Link to={`/postular?oferta=${oferta.id}`} className="btn btn-aqua btn-sm mt-3">
                            <i className="bi bi-send me-1" aria-hidden="true" />Postular
                          </Link>
                        </div>
                      </div>

                      <div className="row g-3 mt-2 small">
                        <div className="col-md-3">
                          <strong>Rango salarial</strong>
                          <div>{formatearMonto(oferta.salarioMin)} – {formatearMonto(oferta.salarioMax)}</div>
                        </div>
                        <div className="col-md-3">
                          <strong>Requisitos</strong>
                          <div>{oferta.requisitos || 'No informados'}</div>
                        </div>
                        <div className="col-md-3">
                          <strong>Funciones</strong>
                          <div>{oferta.funciones || 'No informadas'}</div>
                        </div>
                        <div className="col-md-3">
                          <strong>Beneficios</strong>
                          <div>{oferta.beneficios || 'No informados'}</div>
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
