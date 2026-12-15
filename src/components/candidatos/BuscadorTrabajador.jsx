import { useEffect, useRef, useState } from 'react';

import { buscarTrabajadores } from '../../services/trabajadoresApi.js';

export default function BuscadorTrabajador({
  seleccionado,
  onSeleccionar,
  deshabilitado = false,
}) {
  const [consulta, setConsulta] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState('');
  const [abierto, setAbierto] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!abierto || seleccionado) return undefined;

    let vigente = true;
    const texto = consulta.trim();
    const espera = setTimeout(async () => {
      setBuscando(true);
      setError('');

      try {
        const respuesta = await buscarTrabajadores(texto);
        if (!vigente) return;

        if (!respuesta?.ok) {
          setResultados([]);
          setError(respuesta?.mensaje ?? 'No fue posible buscar trabajadores.');
        } else {
          setResultados(respuesta.trabajadores ?? []);
        }
      } catch {
        if (vigente) {
          setResultados([]);
          setError('No fue posible buscar trabajadores.');
        }
      } finally {
        if (vigente) setBuscando(false);
      }
    }, 280);

    return () => {
      vigente = false;
      clearTimeout(espera);
    };
  }, [abierto, consulta, seleccionado]);

  function elegir(trabajador) {
    onSeleccionar?.(trabajador);
    setAbierto(false);
    setError('');
  }

  function cambiar() {
    onSeleccionar?.(null);
    setConsulta('');
    setResultados([]);
    setAbierto(true);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  if (seleccionado) {
    return (
      <div className="buscador-trabajador">
        <div className="buscador-trabajador__seleccionado">
          <span className="buscador-trabajador__icono">
            <i className="bi bi-person-check" aria-hidden="true" />
          </span>
          <div className="buscador-trabajador__datos">
            <strong>{seleccionado.nombreCompleto}</strong>
            <span>{seleccionado.rut} · {seleccionado.correo}</span>
            <span>
              Cargo actual: {seleccionado.cargo} · {seleccionado.familiaCargo}
            </span>
            <span>{seleccionado.unidad}</span>
          </div>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={cambiar}
            disabled={deshabilitado}
          >
            Cambiar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="buscador-trabajador">
      <label className="form-label" htmlFor="buscador-trabajador">
        Buscar trabajador
      </label>
      <div className="input-group">
        <span className="input-group-text bg-white border-end-0" aria-hidden="true">
          <i className="bi bi-search" />
        </span>
        <input
          ref={inputRef}
          type="search"
          className="form-control border-start-0"
          id="buscador-trabajador"
          placeholder="Nombre, RUT, correo, cargo o familia"
          value={consulta}
          onChange={(evento) => {
            setConsulta(evento.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          disabled={deshabilitado}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={abierto}
          aria-controls="resultados-trabajadores"
        />
        {buscando && (
          <span className="input-group-text bg-white border-start-0" aria-hidden="true">
            <span className="spinner-border spinner-border-sm text-primary" />
          </span>
        )}
      </div>
      <div className="form-text">
        Puedes escribir nombre, RUT, correo, cargo actual o familia de cargo.
      </div>

      {error && <div className="alert alert-danger small mt-2 mb-0" role="alert">{error}</div>}

      {abierto && !buscando && (
        <div className="buscador-trabajador__resultados" id="resultados-trabajadores" role="listbox">
          {resultados.length === 0 ? (
            <p className="small text-muted-aqua mb-0 p-2">No se encontraron trabajadores activos.</p>
          ) : (
            resultados.map((trabajador) => (
              <button
                key={trabajador.idTrabajador}
                type="button"
                className="buscador-trabajador__opcion"
                role="option"
                aria-selected="false"
                onClick={() => elegir(trabajador)}
              >
                <span className="buscador-trabajador__opcion-avatar" aria-hidden="true">
                  {trabajador.nombres?.charAt(0)}{trabajador.apellidoPaterno?.charAt(0)}
                </span>
                <span className="buscador-trabajador__opcion-texto">
                  <strong>{trabajador.nombreCompleto}</strong>
                  <span>{trabajador.rut} · {trabajador.correo}</span>
                  <span>{trabajador.cargo} · {trabajador.familiaCargo} · {trabajador.unidad}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
