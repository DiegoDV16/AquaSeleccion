import PageHeader from '../../components/ui/PageHeader.jsx';
import BotonGuiaUso from '../../components/ui/BotonGuiaUso.jsx';

export default function GuiaUso({ guia, modulo, descripcion, archivo, secciones }) {
  return (
    <>
      <PageHeader
        etiqueta={`Módulo ${modulo}`}
        titulo="Guía de uso"
        descripcion={descripcion}
        acciones={<BotonGuiaUso guia={guia} etiqueta="Descargar guía" className="btn btn-aqua btn-sm" />}
      />

      <div className="aqua-card">
        <div className="card-body">
          <div className="row g-4 align-items-start">
            <div className="col-lg-7">
              <span className="public-eyebrow">Documento de apoyo</span>
              <h2 className="h4 mt-1 mb-2">Cómo usar el módulo {modulo}</h2>
              <p className="text-muted-aqua mb-3">
                Esta guía explica el flujo completo, los estados, las acciones disponibles y las buenas prácticas
                de seguridad del módulo. Está disponible en Word para consulta y descarga.
              </p>
              <h3 className="h6">La guía incluye</h3>
              <ul className="mb-0">
                {secciones.map((seccion) => (
                  <li key={seccion}>{seccion}</li>
                ))}
              </ul>
            </div>
            <div className="col-lg-5">
              <div className="guia-download-card">
                <span className="stat-icon bg-tint-primary is-solid" aria-hidden="true">
                  <i className="bi bi-file-earmark-word" />
                </span>
                <h3 className="h6 mt-3 mb-1">Guía de uso · {modulo}</h3>
                <p className="text-muted-aqua small mb-3">
                  Documento Word con capturas reales de las pantallas principales.
                </p>
                <BotonGuiaUso
                  guia={guia}
                  etiqueta="Descargar guía en Word"
                  className="btn btn-aqua w-100"
                />
                <small className="text-muted-aqua d-block mt-2 text-break">{archivo}</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
