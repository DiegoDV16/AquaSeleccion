import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AsistenteEntrevista from './AsistenteEntrevista.jsx';
import { obtenerEntrevista, transcribirEntrevista } from '../../services/llm.jsx';

vi.mock('../../services/llm.jsx', () => ({
  analizarEntrevista: vi.fn(),
  obtenerEntrevista: vi.fn(),
  transcribirEntrevista: vi.fn(),
}));

describe('AsistenteEntrevista', () => {
  beforeEach(() => {
    obtenerEntrevista.mockReset().mockResolvedValue({ ok: true, entrevista: null });
    transcribirEntrevista.mockReset().mockResolvedValue({
      ok: true,
      segmentos: [
        { hablante: 'Hablante 1', marcaTiempo: '00:01', texto: 'Pregunta del entrevistador.' },
        { hablante: 'Hablante 2', marcaTiempo: '00:05', texto: 'Respuesta profesional del postulante con experiencia laboral amplia.' },
      ],
    });
  });

  it('requiere consentimiento y prepara la transcripcion de la voz seleccionada para Jefatura', async () => {
    const user = userEvent.setup();
    const onTranscripcionPreparada = vi.fn();
    render(
      <AsistenteEntrevista
        idSolicitud="12"
        onTranscripcionPreparada={onTranscripcionPreparada}
      />
    );
    const archivo = new File(['audio'], 'entrevista.mp3', { type: 'audio/mpeg' });

    await user.upload(screen.getByLabelText(/Audio o video completo/), archivo);
    expect(screen.getByRole('button', { name: /Subir y transcribir audio/ })).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: /consentimiento explicito/ }));
    await user.click(screen.getByRole('button', { name: /Subir y transcribir audio/ }));
    await screen.findByLabelText(/Hablante correspondiente al postulante/);
    await user.selectOptions(screen.getByLabelText(/Hablante correspondiente al postulante/), 'Hablante 2');

    const texto = screen.getByLabelText(/Transcripcion del postulante/);
    expect(texto.value).toContain('Respuesta profesional');
    expect(texto.value).not.toContain('Pregunta del entrevistador');
    expect(onTranscripcionPreparada).toHaveBeenLastCalledWith({
      hablante: 'Hablante 2',
      transcripcion: expect.stringContaining('Respuesta profesional'),
    });
    expect(screen.queryByRole('button', { name: /Guardar transcripcion para el Analista/ })).not.toBeInTheDocument();
  });
});
