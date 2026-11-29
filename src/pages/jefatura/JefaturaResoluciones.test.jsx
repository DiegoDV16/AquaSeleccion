import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import JefaturaResoluciones from './JefaturaResoluciones.jsx';
import { listarSolicitudesJefatura } from '../../services/solicitudesApi.js';

vi.mock('../../services/solicitudesApi.js', () => ({
  decidirSolicitudJefatura: vi.fn(),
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
    const { container } = render(<JefaturaResoluciones />);

    expect(await screen.findByText('La postulante describe su experiencia laboral reciente.')).toBeInTheDocument();
    expect(screen.getByText(/Observaciones del Evaluador:/)).toBeInTheDocument();
    expect(container.querySelector('audio')).toHaveAttribute(
      'src',
      'backend/api/evaluaciones/audio.php?idSolicitud=8',
    );
  });
});
