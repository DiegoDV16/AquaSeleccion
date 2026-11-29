import { describe, expect, it } from 'vitest';

import {
  contarPreguntasConfirmadas,
  MIN_PREGUNTAS_RESPONDIDAS,
  PREGUNTAS_ENTREVISTA,
} from './preguntasEntrevista.js';

describe('preguntas de entrevista', () => {
  it('define las siete preguntas requeridas y el umbral de cinco', () => {
    expect(PREGUNTAS_ENTREVISTA).toHaveLength(7);
    expect(MIN_PREGUNTAS_RESPONDIDAS).toBe(5);
  });

  it('cuenta IDs únicos válidos sin aceptar valores ajenos al formulario', () => {
    expect(contarPreguntasConfirmadas(['experiencia', 'experiencia', 'crisis', 'invalida'])).toBe(2);
  });
});
