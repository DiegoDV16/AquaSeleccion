export const PREGUNTAS_ENTREVISTA = [
  { id: 'experiencia', texto: '¿Cuáles han sido tus experiencias laborales más recientes?' },
  { id: 'descripcion', texto: '¿Cómo te describirías como persona?' },
  { id: 'fortalezas', texto: '¿Cuáles consideras que son tus tres principales fortalezas?' },
  { id: 'debilidades', texto: '¿Cuáles son tus principales debilidades?' },
  { id: 'companeros', texto: '¿Cómo crees que te describirían tus antiguos compañeros de trabajo?' },
  { id: 'crisis', texto: '¿Cómo reaccionas frente a crisis?' },
  { id: 'diferencia', texto: '¿Qué te diferencia de otros candidatos?' },
];

export const MIN_PREGUNTAS_RESPONDIDAS = 5;

export function contarPreguntasConfirmadas(ids = []) {
  const idsValidos = new Set(PREGUNTAS_ENTREVISTA.map((pregunta) => pregunta.id));
  return new Set(ids.filter((id) => idsValidos.has(id))).size;
}
