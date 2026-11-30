import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import JefaturaResoluciones from './JefaturaResoluciones.jsx';
import { generarResumenJefatura, listarSolicitudesJefatura } from '../../services/solicitudesApi.js';

vi.mock('../../services/solicitudesApi.js', () => ({
  decidirSolicitudJefatura: vi.fn(),
  generarResumenJefatura: vi.fn(),
  listarSolicitudesJefatura: vi.fn(),
}));

describe('JefaturaResoluciones', () => {
  beforeEach(() => {
    listarSolicitudesJefatura.mockResolvedValue({
      ok: true,
      solicitudes: [{
        id: 8,
        fechaAsignacion: '2026-11-28',
        candidato: {
          nombreCompleto: 'Camila Rojas Pérez',
          familiaCargo: 'Personas',
          cargo: 'Analista de Personas',
        },
        evaluacion: {
          resultado: 'apto',
          observacion: 'Presenta competencias alineadas con el cargo.',
        },
        analisis: null,
        transcripcion: 'La postulante describe su experiencia laboral reciente.',
        nombreAudio: 'entrevista.webm',
        tipoMime: 'audio/webm',
      }],
    });
  });

  it('muestra la transcripcion y la grabacion recibidas directamente del Evaluador', async () => {
    const user = userEvent.setup();
    const { container } = render(<JefaturaResoluciones />);

    expect(await screen.findByText('Camila Rojas Pérez')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Revisar' }));

    expect(screen.getByText('La postulante describe su experiencia laboral reciente.')).toBeInTheDocument();
    expect(screen.getByText(/Observaciones del Evaluador:/)).toBeInTheDocument();
    expect(container.querySelector('audio')).toHaveAttribute(
      'src',
      'backend/api/evaluaciones/audio.php?idSolicitud=8',
    );
  });

  it('permite buscar postulantes y genera el resumen ejecutivo', async () => {
    const user = userEvent.setup();
    generarResumenJefatura.mockResolvedValue({
      ok: true,
      resumen: {
        sintesis: 'La candidata acredita experiencia en atención al cliente.',
        evidenciasEntrevista: [{
          cita: 'Tengo experiencia en atención al cliente.',
          marcaTiempo: '00:03',
          competencia: 'Experiencia',
        }],
        fortalezas: ['Experiencia declarada'],
        brechas: [],
        puntosVerificar: ['Confirmar disponibilidad'],
        informacionFaltante: [],
        aviso: 'Resumen generado por IA.',
      },
    });

    render(<JefaturaResoluciones />);
    await screen.findByText('Camila Rojas Pérez');

    await user.type(screen.getByLabelText('Buscar postulante'), 'camila');
    expect(screen.getByText('1 coincidencia de 1 postulante.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Revisar' }));
    await user.click(screen.getByRole('button', { name: 'Generar resumen con IA' }));

    expect(await screen.findByText('La candidata acredita experiencia en atención al cliente.')).toBeInTheDocument();
    expect(generarResumenJefatura).toHaveBeenCalledWith(8);
  });
});
