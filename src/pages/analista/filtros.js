/**
 * filtros.js
 * Filtros de las pantallas del Analista. Se mantienen fuera de los componentes
 * para poder probarlos con Vitest sin renderizar React.
 */

const SOLICITUDES_FINALIZADAS = new Set(['finalizada', 'seleccionado', 'rechazada_analista']);
const SOLICITUDES_PENDIENTES = new Set([
  'pendiente',
  'en_proceso',
  'pendiente_analista',
  'devuelta_evaluador',
  'aprobada_evaluador',
  'pendiente_jefatura',
]);

/**
 * Filtra candidatos por texto (nombre, correo o telefono), origen y rango de
 * fechas de postulacion.
 *
 * @param {Array<object>} candidatos
 * @param {{ busqueda?: string, tipo?: string, fechaDesde?: string, fechaHasta?: string }} opciones
 * @returns {Array<object>}
 */
export function filtrarCandidatos(
  candidatos,
  { busqueda = '', tipo = 'todas', fechaDesde = '', fechaHasta = '' } = {},
) {
  const texto = busqueda.trim().toLowerCase();

  return candidatos.filter((candidato) => {
    const coincideTexto =
      texto === '' ||
      String(candidato.nombreCompleto ?? '').toLowerCase().includes(texto) ||
      String(candidato.correo ?? '').toLowerCase().includes(texto) ||
      String(candidato.telefono ?? '').toLowerCase().includes(texto);
    const coincideTipo = tipo === 'todas' || candidato.tipoPostulacion === tipo;
    const fecha = String(candidato.fechaPostulacion ?? candidato.fecha_postulacion ?? '');
    const coincideFecha =
      (fechaDesde === '' || (fecha !== '' && fecha >= fechaDesde)) &&
      (fechaHasta === '' || (fecha !== '' && fecha <= fechaHasta));

    return coincideTexto && coincideTipo && coincideFecha;
  });
}

/**
 * Filtra solicitudes por estado, texto, cargo, evaluador y fecha de solicitud.
 * Las solicitudes rechazadas por Jefatura se excluyen del listado del Analista.
 *
 * @param {Array<object>} solicitudes
 * @param {{ estado?: string, texto?: string, idCargo?: string|number, idEvaluador?: string|number, fechaDesde?: string }} filtros
 * @returns {Array<object>}
 */
export function filtrarSolicitudes(
  solicitudes,
  { estado = 'todas', texto = '', idCargo = 'todos', idEvaluador = 'todos', fechaDesde = '' } = {},
) {
  const busqueda = texto.trim().toLowerCase();

  return solicitudes.filter((solicitud) => {
    const candidato = solicitud.candidato ?? {};
    const coincideEstado =
      solicitud.estado !== 'rechazado' &&
      (
        estado === 'todas' ||
        (estado === 'pendientes' && SOLICITUDES_PENDIENTES.has(solicitud.estado)) ||
        (estado === 'finalizadas' && SOLICITUDES_FINALIZADAS.has(solicitud.estado)) ||
        (!['todas', 'pendientes', 'finalizadas'].includes(estado) && solicitud.estado === estado)
      );
    const coincideCargo = idCargo === 'todos' || String(candidato.idCargo) === String(idCargo);
    const coincideEvaluador =
      idEvaluador === 'todos' || String(solicitud.evaluador?.id ?? '') === String(idEvaluador);
    const coincideFecha =
      fechaDesde === '' ||
      (solicitud.fechaSolicitud !== null && solicitud.fechaSolicitud >= fechaDesde);
    const coincideTexto =
      busqueda === '' ||
      String(solicitud.id).includes(busqueda) ||
      `SOL-${String(solicitud.id).padStart(4, '0')}`.toLowerCase().includes(busqueda) ||
      String(candidato.nombreCompleto ?? '').toLowerCase().includes(busqueda) ||
      String(candidato.correo ?? '').toLowerCase().includes(busqueda);

    return coincideEstado && coincideCargo && coincideEvaluador && coincideFecha && coincideTexto;
  });
}
