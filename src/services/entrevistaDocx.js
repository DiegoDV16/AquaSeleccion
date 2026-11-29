import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';

function parrafo(texto, opciones = {}) {
  return new Paragraph({
    children: [new TextRun(String(texto))],
    ...opciones,
  });
}

function parrafosLista(titulo, valores) {
  return [
    new Paragraph({ text: titulo, heading: HeadingLevel.HEADING_2 }),
    ...(valores.length
      ? valores.map((valor) => new Paragraph({ text: valor, bullet: { level: 0 } }))
      : [parrafo('No se identificaron elementos con evidencia suficiente.')]),
  ];
}

export function crearInformeDocx({ analisis, candidato, cargo, criterios, fecha, transcripcion }) {
  const evidencias = (analisis.evidencias ?? []).flatMap((evidencia) => [
    parrafo(`${evidencia.criterio} · ${evidencia.fuente}`),
    parrafo(`Evidencia: ${evidencia.cita}`),
    parrafo(`Lectura: ${evidencia.interpretacion}`),
  ]);
  const documento = new Document({
    sections: [{
      children: [
        new Paragraph({ text: 'Informe de apoyo para entrevista', heading: HeadingLevel.TITLE }),
        parrafo(`Postulante: ${candidato}`),
        parrafo(`Cargo: ${cargo}`),
        parrafo(`Fecha de generación: ${fecha}`),
        new Paragraph({ text: 'Criterios laborales evaluados', heading: HeadingLevel.HEADING_2 }),
        parrafo(criterios),
        new Paragraph({ text: `Puntaje referencial: ${analisis.puntaje}/100`, heading: HeadingLevel.HEADING_1 }),
        parrafo(analisis.aviso),
        new Paragraph({ text: 'Síntesis', heading: HeadingLevel.HEADING_2 }),
        parrafo(analisis.resumen),
        ...parrafosLista('Fortalezas con evidencia', analisis.fortalezas ?? []),
        ...parrafosLista('Brechas o antecedentes a profundizar', analisis.brechas ?? []),
        new Paragraph({ text: 'Evidencias consideradas', heading: HeadingLevel.HEADING_2 }),
        ...(evidencias.length ? evidencias : [parrafo('No se incluyeron citas específicas.')]),
        new Paragraph({ text: 'Transcripción seleccionada del postulante', heading: HeadingLevel.HEADING_2 }),
        parrafo(transcripcion),
        parrafo('La IA no toma decisiones de contratación o descarte. El evaluador debe revisar la evidencia y realizar la valoración final.'),
      ],
    }],
  });

  return Packer.toBlob(documento);
}
