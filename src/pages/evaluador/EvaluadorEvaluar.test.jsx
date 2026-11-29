import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import EvaluadorEvaluar from './EvaluadorEvaluar.jsx';
import { AuthContext } from '../../context/AuthContext.js';
import { FUTURO_ROUTER } from '../../routes/futuroRouter.js';
import { enviarSolicitudAJefatura, guardarEvaluacion, obtenerMiSolicitud } from '../../services/solicitudesApi.js';

vi.mock('../../services/solicitudesApi.js', () => ({
  enviarSolicitudAJefatura: vi.fn(),
  guardarEvaluacion: vi.fn(),
  obtenerMiSolicitud: vi.fn(),
}));

vi.mock('../../services/candidatosApi.js', () => ({
  descargarCv: vi.fn(),
}));

vi.mock('../../components/evaluaciones/AsistenteEntrevista.jsx', () => ({
  default: ({ onTranscripcionPreparada }) => (
    <button
      type="button"
      onClick={() => onTranscripcionPreparada({
        hablante: 'Hablante 2',
        transcripcion: 'Transcripcion completa del postulante con evidencia suficiente para evaluar.',
      })}
    >
      Marcar transcripcion lista
    </button>
  ),
}));

const SOLICITUD = {
  id: 1,
  estado: 'pendiente',
  fechaAsignacion: '2026-11-01',
  candidato: {
    nombreCompleto: 'Camila Rojas Pérez',
    nombres: 'Camila',
    apellidoPaterno: 'Rojas',
    apellidoMaterno: 'Pérez',
    correo: 'camila.rojas@example.cl',
    telefono: '+56912345678',
    cargo: 'Analista de Personas',
    familiaCargo: 'Personas',
    tipoPostulacion: 'externa',
    fechaPostulacion: '2026-10-30',
    cvArchivo: null,
  },
  evaluacion: null,
};

function renderizarEvaluacion() {
  return render(
    <AuthContext.Provider value={{ usuario: { id: 3, nombre: 'Rodrigo Salazar' } }}>
      <MemoryRouter initialEntries={['/evaluador/evaluar/1']} future={FUTURO_ROUTER}>
        <Routes>
          <Route path="/evaluador/evaluar/:id" element={<EvaluadorEvaluar />} />
          <Route path="/evaluador/mis-solicitudes" element={<p>Listado de solicitudes</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('EvaluadorEvaluar', () => {
  beforeEach(() => {
    enviarSolicitudAJefatura.mockReset();
    guardarEvaluacion.mockReset();
    obtenerMiSolicitud.mockReset();
    obtenerMiSolicitud.mockResolvedValue({ ok: true, solicitud: SOLICITUD });
    guardarEvaluacion.mockResolvedValue({ ok: true, mensaje: 'Evaluación guardada.' });
    enviarSolicitudAJefatura.mockResolvedValue({ ok: true, estado: 'pendiente_jefatura' });
  });

  it('valida audio, resultado y observaciones antes de enviar a Jefatura', async () => {
    const user = userEvent.setup();
    renderizarEvaluacion();

    await screen.findByRole('heading', { name: /Evaluación psicológica/ });
    await user.click(screen.getByRole('button', { name: /Enviar a Jefatura/ }));

    expect(await screen.findByText('Transcribe el audio, selecciona la voz del postulante y revisa el texto antes de enviarlo.')).toBeInTheDocument();
    expect(
      screen.getByText('Detalla las observaciones (minimo 20 caracteres).')
    ).toBeInTheDocument();
    expect(guardarEvaluacion).not.toHaveBeenCalled();
  });

  it('mantiene las sugerencias ocultas inicialmente y anima su despliegue', async () => {
    const user = userEvent.setup();
    renderizarEvaluacion();

    await screen.findByText('Formulario de evaluación');
    const botonSugerencias = screen.getByRole('button', { name: 'Sugerencias' });
    const panelSugerencias = document.getElementById(botonSugerencias.getAttribute('aria-controls'));

    expect(panelSugerencias).not.toBeNull();
    expect(botonSugerencias).toHaveAttribute('aria-expanded', 'false');
    expect(panelSugerencias).not.toHaveClass('is-open');

    await user.click(botonSugerencias);

    expect(botonSugerencias).toHaveAttribute('aria-expanded', 'true');
    expect(panelSugerencias).toHaveClass('is-open');
    expect(screen.getByText(/¿Cuáles han sido tus experiencias laborales más recientes/)).toBeInTheDocument();

    await user.click(botonSugerencias);
    expect(botonSugerencias).toHaveAttribute('aria-expanded', 'false');
    expect(panelSugerencias).not.toHaveClass('is-open');
  });

  it('envía directamente a Jefatura la transcripcion y evaluacion', async () => {
    const user = userEvent.setup();
    guardarEvaluacion.mockResolvedValue({
      ok: true,
      estado: 'pendiente_jefatura',
      resultado: 'apto',
      idEvaluacion: 10,
      fechaEvaluacion: '2026-11-28',
    });
    renderizarEvaluacion();

    await screen.findByRole('heading', { name: /Evaluación psicológica/ });
    await user.click(screen.getByRole('button', { name: /Marcar transcripcion lista/ }));
    await user.selectOptions(screen.getByLabelText(/Resultado/), 'apto');
    await user.type(
      screen.getByLabelText(/Observaciones psicolaborales/),
      'Cumple con las competencias requeridas para el cargo.'
    );
    await user.click(screen.getByRole('button', { name: /Enviar a Jefatura/ }));

    await waitFor(() => {
      expect(guardarEvaluacion).toHaveBeenCalledWith(
        expect.objectContaining({
          idSolicitud: '1',
          accion: 'finalizar',
          resultado: 'apto',
          observaciones: 'Cumple con las competencias requeridas para el cargo.',
          hablante: 'Hablante 2',
          transcripcion: 'Transcripcion completa del postulante con evidencia suficiente para evaluar.',
        })
      );
    });
    expect(await screen.findByRole('heading', { name: /Solicitud enviada a Jefatura/ })).toBeInTheDocument();
    expect(enviarSolicitudAJefatura).not.toHaveBeenCalled();
  });

  it('permite al Evaluador remitir a Jefatura una solicitud aprobada por el Analista', async () => {
    const user = userEvent.setup();
    obtenerMiSolicitud.mockResolvedValue({
      ok: true,
      solicitud: { ...SOLICITUD, estado: 'aprobada_evaluador' },
    });
    renderizarEvaluacion();

    await screen.findByRole('heading', { name: /Evaluación psicológica/ });
    await user.click(screen.getByRole('button', { name: /Enviar solicitud a Jefatura/ }));

    await waitFor(() => {
      expect(enviarSolicitudAJefatura).toHaveBeenCalledWith('1');
    });
    expect(await screen.findByRole('heading', { name: /Solicitud enviada a Jefatura/ })).toBeInTheDocument();
  });
});
