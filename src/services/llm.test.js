import { beforeEach, describe, expect, it, vi } from 'vitest';

import { peticionFormulario } from './http.js';
import { analizarEntrevista, transcribirEntrevista } from './llm.jsx';

vi.mock('./http.js', () => ({
  peticionFormulario: vi.fn(),
}));

describe('servicio de IA para entrevistas', () => {
  beforeEach(() => {
    peticionFormulario.mockReset();
  });

  it('envía audio consentido al endpoint de transcripción', () => {
    const datos = { idSolicitud: '5', consentimiento: '1', audio: new File(['audio'], 'entrevista.mp3') };

    transcribirEntrevista(datos);

    expect(peticionFormulario).toHaveBeenCalledWith(
      'backend/api/evaluaciones/transcribir_entrevista.php',
      datos,
    );
  });

  it('envía CV y entrevista al endpoint de análisis', () => {
    const datos = {
      idSolicitud: '5',
      consentimiento: '1',
      transcripcion: 'Transcripción de entrevista de prueba.',
      criterios: 'Experiencia relevante para el cargo.',
      cvTexto: 'Experiencia profesional del candidato.',
    };

    analizarEntrevista(datos);

    expect(peticionFormulario).toHaveBeenCalledWith(
      'backend/api/evaluaciones/analizar_entrevista.php',
      datos,
    );
  });
});
