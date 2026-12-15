import { useCallback, useEffect, useMemo, useState } from 'react';

import PageHeader from '../../components/ui/PageHeader.jsx';
import { listarFamiliasCargos } from '../../services/catalogosApi.js';
import {
  actualizarOferta,
  cambiarEstadoOferta,
  crearOferta,
  listarOfertasAdmin,
} from '../../services/ofertasApi.js';

const FORMULARIO_INICIAL = {
  idOferta: '',
  titulo: '',
  idFamiliaCargo: '',
  idCargo: '',
  ubicacion: '',
  modalidad: 'Presencial',
  fechaPublicacion: '',
  fechaCierre: '',
  vacantes: 1,
  descripcion: '',
  requisitos: '',
  funciones: '',
  beneficios: '',
  salarioMin: '',
  salarioMax: '',
  estado: 'borrador',
};

const ESTADOS = {
  borrador: 'Borrador',
  publicada: 'Publicada',
  despublicada: 'Despublicada',
  cerrada: 'Cerrada',
};

function ofertaAFormulario(oferta) {
  return {
    idOferta: oferta.id,
    titulo: oferta.titulo ?? '',
    idFamiliaCargo: String(oferta.idFamiliaCargo ?? ''),
    idCargo: String(oferta.idCargo ?? ''),
    ubicacion: oferta.ubicacion ?? '',
    modalidad: oferta.modalidad ?? 'Presencial',
    fechaPublicacion: oferta.fechaPublicacion ?? '',
    fechaCierre: oferta.fechaCierre ?? '',
    vacantes: oferta.vacantes ?? 1,
    descripcion: oferta.descripcion ?? '',
    requisitos: oferta.requisitos ?? '',
    funciones: oferta.funciones ?? '',
    beneficios: oferta.beneficios ?? '',
    salarioMin: oferta.salarioMin ?? '',
    salarioMax: oferta.salarioMax ?? '',
    estado: oferta.estado ?? 'borrador',
  };
}

export default function AdminOfertas() {
  const [ofertas, setOfertas] = useState([]);
  const [familias, setFamilias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
  const [guardando, setGuardando] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    const [respuestaOfertas, respuestaFamilias] = await Promise.all([
      listarOfertasAdmin(),
      listarFamiliasCargos(),
    ]);

    if (!respuestaOfertas?.ok) {
      setError(respuestaOfertas?.mensaje ?? 'No se pudieron cargar las ofertas.');
    } else {
      setOfertas(respuestaOfertas.ofertas ?? []);
    }

    if (respuestaFamilias?.ok) {
      setFamilias(respuestaFamilias.familias ?? []);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cargos = useMemo(() => {
    const familia = familias.find((item) => String(item.id) === String(formulario.idFamiliaCargo));
    return familia?.cargos ?? [];
  }, [familias, formulario.idFamiliaCargo]);

  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return ofertas;
    return ofertas.filter((oferta) =>
      [oferta.titulo, oferta.cargo, oferta.familiaCargo, oferta.codigo, oferta.ubicacion]
        .some((valor) => String(valor ?? '').toLowerCase().includes(texto)),
    );
  }, [ofertas, busqueda]);

  function actualizarCampo(evento) {
    const { name, value } = evento.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
  }

  function abrirCrear() {
    setFormulario(FORMULARIO_INICIAL);
    setMensaje('');
    setError('');
    setModalAbierto(true);
  }

  function abrirEditar(oferta) {
    setFormulario(ofertaAFormulario(oferta));
    setMensaje('');
    setError('');
    setModalAbierto(true);
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (guardando) return;
    setGuardando(true);
    setError('');

    const datos = { ...formulario, idCargo: Number(formulario.idCargo), vacantes: Number(formulario.vacantes) };
    const respuesta = formulario.idOferta
      ? await actualizarOferta({ ...datos, idOferta: formulario.idOferta })
      : await crearOferta(datos);

    setGuardando(false);
    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudo guardar la oferta.');
      return;
    }
    setModalAbierto(false);
    setMensaje(respuesta.mensaje);
    await cargar();
  }

  async function cambiarEstado(oferta, estado) {
    setError('');
    setMensaje('');
    const respuesta = await cambiarEstadoOferta({ idOferta: oferta.id, estado });
    if (!respuesta?.ok) {
      setError(respuesta?.mensaje ?? 'No se pudo cambiar el estado de la oferta.');
      return;
    }
    setMensaje(respuesta.mensaje);
    await cargar();
  }

  return (
    <>
      <PageHeader
        etiqueta="Modulo Administrador"
        titulo="Gestion de ofertas"
        descripcion="Crea, publica, despublica y cierra las ofertas laborales."
        acciones={
          <button type="button" className="btn btn-aqua btn-sm" onClick={abrirCrear}>
            <i className="bi bi-plus-lg me-1" aria-hidden="true" />Nueva oferta
          </button>
        }
      />

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {mensaje && <div className="alert alert-success" role="status">{mensaje}</div>}

      <div className="aqua-card">
        <div className="card-header">
          <div className="row g-2 align-items-center">
            <div className="col-lg-6">
              <label className="visually-hidden" htmlFor="buscar-ofertas-admin">Buscar ofertas</label>
              <input
                id="buscar-ofertas-admin"
                type="search"
                className="form-control form-control-sm"
                placeholder="Buscar por titulo, cargo, codigo o ubicacion"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
              />
            </div>
            <div className="col-lg-6 text-lg-end">
              <button type="button" className="btn btn-soft btn-sm" onClick={cargar}>
                <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />Actualizar
              </button>
            </div>
          </div>
        </div>
        <div className="table-responsive">
          {cargando ? (
            <div className="text-center py-5 text-muted-aqua">
              <div className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
              <p className="mb-0">Cargando ofertas...</p>
            </div>
          ) : visibles.length === 0 ? (
            <div className="text-center py-5 text-muted-aqua">No hay ofertas registradas.</div>
          ) : (
            <table className="table aqua-table align-middle mb-0">
              <thead>
                <tr>
                  <th>Codigo</th>
                  <th>Oferta</th>
                  <th>Cargo / familia</th>
                  <th>Vacantes</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((oferta) => (
                  <tr key={oferta.id}>
                    <td className="text-muted-aqua">{oferta.codigo}</td>
                    <td>
                      <strong>{oferta.titulo}</strong>
                      <div className="small text-muted-aqua">{oferta.ubicacion} · {oferta.modalidad}</div>
                    </td>
                    <td>
                      {oferta.cargo}
                      <div className="small text-muted-aqua">{oferta.familiaCargo}</div>
                    </td>
                    <td>{oferta.vacantes}</td>
                    <td><span className="badge bg-tint-info">{ESTADOS[oferta.estado] ?? oferta.estado}</span></td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        <button type="button" className="btn btn-soft btn-sm" onClick={() => abrirEditar(oferta)}>
                          Editar
                        </button>
                        {oferta.estado !== 'publicada' && oferta.estado !== 'cerrada' && (
                          <button type="button" className="btn btn-soft btn-sm" onClick={() => cambiarEstado(oferta, 'publicada')}>
                            Publicar
                          </button>
                        )}
                        {oferta.estado === 'publicada' && (
                          <button type="button" className="btn btn-soft btn-sm" onClick={() => cambiarEstado(oferta, 'despublicada')}>
                            Despublicar
                          </button>
                        )}
                        {oferta.estado !== 'cerrada' && (
                          <button type="button" className="btn btn-soft btn-sm text-danger" onClick={() => cambiarEstado(oferta, 'cerrada')}>
                            Cerrar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modalAbierto && (
        <>
          <div className="modal fade show d-block" role="dialog" aria-modal="true" aria-labelledby="oferta-modal-titulo">
            <div className="modal-dialog modal-lg modal-dialog-scrollable">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title" id="oferta-modal-titulo">
                    {formulario.idOferta ? 'Editar oferta' : 'Nueva oferta'}
                  </h5>
                  <button type="button" className="btn-close" onClick={() => setModalAbierto(false)} aria-label="Cerrar" />
                </div>
                <form className="aqua-form" onSubmit={guardar}>
                  <div className="modal-body">
                    <div className="row g-3">
                      <div className="col-md-8">
                        <label className="form-label" htmlFor="oferta-titulo">Titulo</label>
                        <input id="oferta-titulo" name="titulo" className="form-control" value={formulario.titulo} onChange={actualizarCampo} required />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label" htmlFor="oferta-estado">Estado</label>
                        <select id="oferta-estado" name="estado" className="form-select" value={formulario.estado} onChange={actualizarCampo}>
                          {Object.entries(ESTADOS).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
                        </select>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="oferta-familia">Familia</label>
                        <select
                          id="oferta-familia"
                          name="idFamiliaCargo"
                          className="form-select"
                          value={formulario.idFamiliaCargo}
                          onChange={(evento) => setFormulario((actual) => ({ ...actual, idFamiliaCargo: evento.target.value, idCargo: '' }))}
                          required
                        >
                          <option value="">Selecciona una familia</option>
                          {familias.map((familia) => <option key={familia.id} value={familia.id}>{familia.nombre}</option>)}
                        </select>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="oferta-cargo">Cargo</label>
                        <select id="oferta-cargo" name="idCargo" className="form-select" value={formulario.idCargo} onChange={actualizarCampo} required>
                          <option value="">Selecciona un cargo</option>
                          {cargos.map((cargo) => <option key={cargo.id} value={cargo.id}>{cargo.nombre}</option>)}
                        </select>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label" htmlFor="oferta-ubicacion">Ubicacion</label>
                        <input id="oferta-ubicacion" name="ubicacion" className="form-control" value={formulario.ubicacion} onChange={actualizarCampo} required />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label" htmlFor="oferta-modalidad">Modalidad</label>
                        <select id="oferta-modalidad" name="modalidad" className="form-select" value={formulario.modalidad} onChange={actualizarCampo}>
                          <option>Presencial</option>
                          <option>Híbrida</option>
                          <option>Remota</option>
                        </select>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label" htmlFor="oferta-vacantes">Vacantes</label>
                        <input id="oferta-vacantes" name="vacantes" type="number" min="1" className="form-control" value={formulario.vacantes} onChange={actualizarCampo} required />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="oferta-publicacion">Fecha publicacion</label>
                        <input id="oferta-publicacion" name="fechaPublicacion" type="date" className="form-control" value={formulario.fechaPublicacion} onChange={actualizarCampo} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="oferta-cierre">Fecha cierre</label>
                        <input id="oferta-cierre" name="fechaCierre" type="date" className="form-control" value={formulario.fechaCierre} onChange={actualizarCampo} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="oferta-salario-min">Salario minimo</label>
                        <input id="oferta-salario-min" name="salarioMin" type="number" min="0" className="form-control" value={formulario.salarioMin} onChange={actualizarCampo} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="oferta-salario-max">Salario maximo</label>
                        <input id="oferta-salario-max" name="salarioMax" type="number" min="0" className="form-control" value={formulario.salarioMax} onChange={actualizarCampo} />
                      </div>
                      {[
                        ['descripcion', 'Descripcion'],
                        ['requisitos', 'Requisitos'],
                        ['funciones', 'Funciones'],
                        ['beneficios', 'Beneficios'],
                      ].map(([campo, etiqueta]) => (
                        <div className="col-12" key={campo}>
                          <label className="form-label" htmlFor={`oferta-${campo}`}>{etiqueta}</label>
                          <textarea id={`oferta-${campo}`} name={campo} className="form-control" rows={3} value={formulario[campo]} onChange={actualizarCampo} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-soft" onClick={() => setModalAbierto(false)}>Cancelar</button>
                    <button type="submit" className="btn btn-aqua" disabled={guardando}>
                      {guardando ? 'Guardando...' : 'Guardar oferta'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      )}
    </>
  );
}
