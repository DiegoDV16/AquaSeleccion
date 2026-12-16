import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { listarOfertasPublicas } from '../../services/ofertasApi.js';

const OFERTAS_POR_PAGINA = 4;

function formatearMonto(valor) {  if (valor === null || valor === undefined) return 'No informado';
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
  const [pagina, setPagina] = useState(1);
  const [paginacion, setPaginacion] = useState({
    pagina: 1,
    porPagina: OFERTAS_POR_PAGINA,
    total: 0,
    totalPaginas: 1,
    desde: 0,
    hasta: 0,
  });
  const hayFiltros = Boolean(busqueda || modalidad || ubicacion);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError('');

    listarOfertasPublicas({
      q: busqueda,
      modalidad,
      ubicacion,
      pagina,
      porPagina: OFERTAS_POR_PAGINA,
    })
      .then((respuesta) => {
        if (!vigente) return;
        if (!respuesta?.ok) {
          setError(respuesta?.mensaje ?? 'No fue posible cargar las ofertas.');
          setOfertas([]);
          return;
        }
        setOfertas(respuesta.ofertas ?? []);
        if (respuesta.paginacion) {
          setPaginacion(respuesta.paginacion);
          if (respuesta.paginacion.pagina !== pagina) {
            setPagina(respuesta.paginacion.pagina);
          }
        }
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
  }, [busqueda, modalidad, ubicacion, pagina]);

  function limpiarFiltros() {
    setBusqueda('');
    setModalidad('');
    setUbicacion('');
    setPagina(1);
  }

  function actualizarBusqueda(valor) {
    setBusqueda(valor);
    setPagina(1);
  }

  function actualizarModalidad(valor) {
    setModalidad(valor);
    setPagina(1);
  }

  function actualizarUbicacion(valor) {
    setUbicacion(valor);
    setPagina(1);
  }

  const paginasVisibles = Array.from(
    { length: Math.min(5, paginacion.totalPaginas) },
    (_, indice) => Math.max(1, Math.min(pagina - 2, paginacion.totalPaginas - 4)) + indice,
  );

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
              <a
                href="/backend/api/guias/descargar.php?guia=portal"
                className="btn btn-soft btn-sm public-login-link"
                download
              >
                <i className="bi bi-file-earmark-word me-1" aria-hidden="true" />
                Guía de postulación
              </a>
              <Link to="/postular" className="btn btn-soft btn-sm public-login-link">Postular</Link>
              <Link to="/login" className="btn btn-soft btn-sm public-login-link">Acceso funcionarios</Link>
            </div>
          </div>
        </div>
      </header>

      <main className="public-main ofertas-page flex-grow-1">
        <div className="container">
          <section className="public-hero ofertas-hero">
            <span className="public-hero-badge">
              <i className="bi bi-briefcase" aria-hidden="true" />
              Ofertas vigentes
            </span>
            <h1>Encuentra tu próxima oportunidad en AquaChile</h1>
            <p className="public-hero-lead">
              Revisa nuestras vacantes, conoce el detalle de cada cargo y postula en línea con tu currículum.
            </p>
          </section>

          <section className="ofertas-filter-panel" aria-labelledby="titulo-filtros-ofertas">
            <div className="ofertas-panel-head">
              <div>
                <span className="public-eyebrow">Explora las vacantes</span>
                <h2 id="titulo-filtros-ofertas">Encuentra la oferta que buscas</h2>
                <p>Filtra por cargo, modalidad o ubicación para acotar los resultados.</p>
              </div>
              {hayFiltros && (
                <button type="button" className="btn btn-soft btn-sm" onClick={limpiarFiltros}>
                  <i className="bi bi-x-circle me-1" aria-hidden="true" />
                  Limpiar filtros
                </button>
              )}
            </div>
            <div className="ofertas-filter-body">
              <div className="row g-3 align-items-end">
                <div className="col-lg-5">
                  <label className="form-label" htmlFor="buscar-ofertas">Buscar oferta</label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-search" aria-hidden="true" /></span>
                    <input
                      id="buscar-ofertas"
                      type="search"
                      className="form-control"
                      placeholder="Cargo, familia, ubicación o palabra clave"
                      value={busqueda}
                      onChange={(evento) => actualizarBusqueda(evento.target.value)}
                    />
                  </div>
                </div>
                <div className="col-md-3">
                  <label className="form-label" htmlFor="modalidad-ofertas">Modalidad</label>
                  <select
                    id="modalidad-ofertas"
                    className="form-select"
                    value={modalidad}
                    onChange={(evento) => actualizarModalidad(evento.target.value)}
                  >
                    <option value="">Todas</option>
                    <option value="presencial">Presencial</option>
                    <option value="híbrida">Híbrida</option>
                    <option value="remota">Remota</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label" htmlFor="ubicacion-ofertas">Ubicación</label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-geo-alt" aria-hidden="true" /></span>
                    <input
                      id="ubicacion-ofertas"
                      type="search"
                      className="form-control"
                      placeholder="Puerto Montt, Calbuco..."
                      value={ubicacion}
                      onChange={(evento) => actualizarUbicacion(evento.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {error && <div className="alert alert-danger" role="alert">{error}</div>}

          <div className="ofertas-results-head">
            <div>
              <span className="public-eyebrow">Resultados</span>
              <h2>Ofertas disponibles</h2>
            </div>
            {!cargando && (
              <div className="ofertas-results-meta">
                <span className="ofertas-sort-note">
                  <i className="bi bi-sort-down" aria-hidden="true" />
                  Más recientes primero
                </span>
                <span className="ofertas-results-count" aria-live="polite">
                  {paginacion.total} {paginacion.total === 1 ? 'oferta encontrada' : 'ofertas encontradas'}
                </span>
              </div>
            )}
          </div>

          {cargando ? (
            <div className="ofertas-state">
              <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
              <p className="mb-0">Cargando ofertas...</p>
            </div>
          ) : ofertas.length === 0 ? (
            <div className="ofertas-state">
              <span className="ofertas-state-icon" aria-hidden="true">
                <i className="bi bi-briefcase" />
              </span>
              <h3>No encontramos ofertas con esos filtros</h3>
              <p>Prueba con otras palabras o limpia los filtros para ver todas las vacantes.</p>
              {hayFiltros && (
                <button type="button" className="btn btn-soft btn-sm" onClick={limpiarFiltros}>
                  Ver todas las ofertas
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="row g-4 ofertas-grid">
              {ofertas.map((oferta) => (
                <div className="col-12 col-xxl-6" key={oferta.id}>
                  <article className="aqua-card oferta-card h-100">
                    <div className="card-body oferta-card-body">
                      <div className="oferta-card-top">
                        <div className="oferta-card-heading">
                          <span className="public-eyebrow">{oferta.codigo} · {oferta.familiaCargo}</span>
                          <h2>{oferta.titulo}</h2>
                          <div className="oferta-meta">
                            <span><i className="bi bi-geo-alt" aria-hidden="true" />{oferta.ubicacion}</span>
                            <span><i className="bi bi-briefcase" aria-hidden="true" />{oferta.cargo}</span>
                            <span><i className="bi bi-laptop" aria-hidden="true" />{oferta.modalidad}</span>
                          </div>
                        </div>
                        <div className="oferta-card-aside">
                          <span className="badge bg-tint-success">
                            {oferta.vacantes} {oferta.vacantes === 1 ? 'vacante' : 'vacantes'}
                          </span>
                          <small className="text-muted-aqua">
                            {oferta.fechaCierre ? `Cierre: ${oferta.fechaCierre}` : 'Sin fecha de cierre'}
                          </small>
                          <Link to={`/postular?oferta=${oferta.id}`} className="btn btn-aqua btn-sm">
                            <i className="bi bi-send me-1" aria-hidden="true" />Postular
                          </Link>
                        </div>
                      </div>

                      <p className="oferta-description">{oferta.descripcion}</p>

                      <dl className="oferta-details">
                        <div>
                          <dt>Rango salarial</dt>
                          <dd>{formatearMonto(oferta.salarioMin)} – {formatearMonto(oferta.salarioMax)}</dd>
                        </div>
                        <div>
                          <dt>Requisitos</dt>
                          <dd>{oferta.requisitos || 'No informados'}</dd>
                        </div>
                        <div>
                          <dt>Funciones</dt>
                          <dd>{oferta.funciones || 'No informadas'}</dd>
                        </div>
                        <div>
                          <dt>Beneficios</dt>
                          <dd>{oferta.beneficios || 'No informados'}</dd>
                        </div>
                      </dl>
                    </div>
                  </article>
                </div>
              ))}
              </div>

              {paginacion.totalPaginas > 1 && (
                <nav className="ofertas-pagination" aria-label="Paginacion de ofertas">
                  <span className="ofertas-pagination-info">
                    Mostrando {paginacion.desde}–{paginacion.hasta} de {paginacion.total} ofertas
                  </span>
                  <ul className="pagination pagination-sm mb-0">
                    <li className={`page-item ${pagina <= 1 ? 'disabled' : ''}`}>
                      <button
                        type="button"
                        className="page-link"
                        onClick={() => setPagina((actual) => Math.max(1, actual - 1))}
                      >
                        Anterior
                      </button>
                    </li>
                    {paginasVisibles.map((numero) => (
                      <li key={numero} className={`page-item ${pagina === numero ? 'active' : ''}`}>
                        <button
                          type="button"
                          className="page-link"
                          onClick={() => setPagina(numero)}
                          aria-current={pagina === numero ? 'page' : undefined}
                        >
                          {numero}
                        </button>
                      </li>
                    ))}
                    <li className={`page-item ${pagina >= paginacion.totalPaginas ? 'disabled' : ''}`}>
                      <button
                        type="button"
                        className="page-link"
                        onClick={() => setPagina((actual) => Math.min(paginacion.totalPaginas, actual + 1))}
                      >
                        Siguiente
                      </button>
                    </li>
                  </ul>
                </nav>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
