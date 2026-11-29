import { describe, expect, it } from 'vitest';

import { crearInformeDocx } from './entrevistaDocx.js';

describe('crearInformeDocx', () => {
  it('genera un archivo Word no vacio con el tipo MIME DOCX', async () => {
    const blob = await crearInformeDocx({
      analisis: {
        puntaje: 74,
        aviso: 'Puntaje orientativo.',
        resumen: 'Resumen respaldado por evidencia.',
        fortalezas: ['Experiencia relacionada.'],
        brechas: ['Falta profundizar un criterio.'],
        evidencias: [],
      },
      candidato: 'Postulante',
      cargo: 'Analista',
      fecha: '28-11-2026',
      transcripcion: 'Respuesta del postulante.',
    });

    expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(blob.size).toBeGreaterThan(0);
  });
});
