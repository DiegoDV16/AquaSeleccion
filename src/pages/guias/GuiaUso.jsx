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

      <div className="row g-4 align-items-start">
        <div className="col-lg-8">
          <section className="aqua-card guia-content-card">
            <div className="card-header d-flex justify-content-between align-items-center gap-3">
              <span>
                <i className="bi bi-journal-text me-2" aria-hidden="true" />
                Contenido de la guía
              </span>
              <span className="badge bg-tint-info">{secciones.length} secciones</span>
            </div>
            <div className="card-body">
              <div className="guia-intro">
                <span className="public-eyebrow">Documento de apoyo</span>
                <h2 className="h4 mt-1 mb-2">Cómo usar el módulo {modulo}</h2>
                <p className="text-muted-aqua mb-0">
                  Esta guía explica el flujo completo, los estados, las acciones disponibles y las buenas prácticas
                  de seguridad del módulo. Está disponible en Word para consulta y descarga.
                </p>
              </div>

              <ol className="guia-topic-list">
                {secciones.map((seccion, indice) => (
                  <li key={seccion}>
                    <span className="guia-topic-number">{String(indice + 1).padStart(2, '0')}</span>
                    <span>{seccion}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>

        <div className="col-lg-4">
          <div className="guia-side-stack">
            <section className="aqua-card guia-download-card">
              <div className="card-body">
                <span className="guia-download-icon" aria-hidden="true">
                  <i className="bi bi-file-earmark-word" />
                </span>
                <span className="public-eyebrow d-block mt-3">Documento Word</span>
                <h3 className="h6 mt-1 mb-2">Guía de uso · {modulo}</h3>
                <p className="text-muted-aqua small mb-3">
                  Documento con capturas reales de las pantallas principales.
                </p>
                <BotonGuiaUso
                  guia={guia}
                  etiqueta="Descargar guía en Word"
                  className="btn btn-aqua w-100"
                />
                <small className="text-muted-aqua d-block mt-2 text-break">{archivo}</small>
              </div>
            </section>

            <section className="aqua-card guia-help-card">
              <div className="card-header">
                <i className="bi bi-lightbulb me-2" aria-hidden="true" />
                Antes de empezar
              </div>
              <div className="card-body">
                <ul className="mb-0">
                  <li>Ingresa con el rol correspondiente al módulo.</li>
                  <li>Usa datos ficticios durante las demostraciones.</li>
                  <li>No compartas credenciales ni enlaces privados.</li>
                  <li>Si un botón no aparece, revisa los permisos de tu rol.</li>
                </ul>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
