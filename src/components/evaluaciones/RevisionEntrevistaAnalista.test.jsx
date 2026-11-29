import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import RevisionEntrevistaAnalista from './RevisionEntrevistaAnalista.jsx';
import { analizarEntrevista, obtenerEntrevista } from '../../services/llm.jsx';

vi.mock('../../services/candidatosApi.js', () => ({
  descargarCv: vi.fn(),
}));

vi.mock('../../services/llm.jsx', () => ({
  analizarEntrevista: vi.fn(),
  obtenerEntrevista: vi.fn(),
}));

describe('RevisionEntrevistaAnalista', () => {
  beforeEach(() => {
    obtenerEntrevista.mockResolvedValue({
      ok: true,
      entrevista: {
        criterios: 'Experiencia, comunicación y resolución de problemas.',
        tipoMime: 'audio/webm',
        nombreArchivo: 'entrevista.webm',
        transcripcion: 'La postulante explica sus experiencias laborales recientes y fortalezas.',
      },
    });
    analizarEntrevista.mockResolvedValue({
      ok: true,
      analisis: {
        puntaje: 78,
        resumen: 'La experiencia guarda relación con el cargo.',
        fortalezas: [],
        brechas: [],
      },
      preguntas: [],
    });
  });

  it('permite generar un análisis complementario cuando la solicitud ya está en Jefatura', async () => {
    const user = userEvent.setup();
    render(
      <RevisionEntrevistaAnalista
        idSolicitud="8"
        candidato={{ id: 2, nombreCompleto: 'Camila Rojas Pérez', cvArchivo: null }}
        cargo="Analista de Personas"
        estado="pendiente_jefatura"
      />,
    );

    expect(await screen.findByText(/la solicitud directamente a Jefatura/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Analizar CV y entrevista con IA/ }));

    await waitFor(() => {
      expect(analizarEntrevista).toHaveBeenCalledWith({
        idSolicitud: '8',
        criterios: 'Experiencia, comunicación y resolución de problemas.',
        cvTexto: '',
      });
    });
    expect(screen.queryByRole('button', { name: /Aprobar para Jefatura/ })).not.toBeInTheDocument();
  });
});
