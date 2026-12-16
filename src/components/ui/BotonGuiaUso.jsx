export default function BotonGuiaUso({ guia, etiqueta = 'Guía de uso', className = 'btn btn-soft btn-sm' }) {
  if (!guia) return null;

  return (
    <a
      className={className}
      href={`/backend/api/guias/descargar.php?guia=${encodeURIComponent(guia)}`}
      download
    >
      <i className="bi bi-file-earmark-word me-1" aria-hidden="true" />
      {etiqueta}
    </a>
  );
}
