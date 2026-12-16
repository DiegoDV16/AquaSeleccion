from pathlib import Path
from datetime import date
import unicodedata

from PIL import Image
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'backend' / 'docs' / 'guias'
CAPTURAS = ROOT / 'docs' / 'guias' / 'capturas'
OUT.mkdir(parents=True, exist_ok=True)

PRIMARY = RGBColor(66, 84, 98)
PRIMARY_DARK = RGBColor(47, 61, 71)
ACCENT = RGBColor(254, 80, 0)
MUTED = RGBColor(95, 109, 119)
WHITE = RGBColor(255, 255, 255)
PRIMARY_HEX = '425462'
PRIMARY_DARK_HEX = '2F3D47'
SURFACE_HEX = 'F5F7F8'
ACCENT_SOFT_HEX = 'FFF2EC'
ACCENT_HEX = 'FE5000'

LOGO_PNG = OUT / '_logo_aquachile.png'
logo_source = ROOT / 'public' / 'ImagenRedes_Aqua.webp'
if logo_source.exists():
    Image.open(logo_source).convert('RGBA').save(LOGO_PNG)


def shade(cell, fill):
    properties = cell._tc.get_or_add_tcPr()
    shading = OxmlElement('w:shd')
    shading.set(qn('w:fill'), fill)
    properties.append(shading)


def set_cell_text(cell, text, *, bold=False, color=None, size=9.5, fill=None, align=None):
    cell.text = ''
    paragraph = cell.paragraphs[0]
    if align is not None:
        paragraph.alignment = align
    run = paragraph.add_run(str(text))
    run.bold = bold
    run.font.size = Pt(size)
    if color is not None:
        run.font.color.rgb = color
    if fill:
        shade(cell, fill)
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    return cell


def add_table(doc, headers, rows, widths=None, font_size=9.2):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = 'Table Grid'
    table.autofit = False
    header_row = table.rows[0]
    header_properties = header_row._tr.get_or_add_trPr()
    repeat_header = OxmlElement('w:tblHeader')
    header_properties.append(repeat_header)
    no_split_header = OxmlElement('w:cantSplit')
    header_properties.append(no_split_header)
    for index, header in enumerate(headers):
        set_cell_text(header_row.cells[index], header, bold=True, color=WHITE, fill=PRIMARY_DARK_HEX, size=font_size)
    for row_index, row in enumerate(rows):
        new_row = table.add_row()
        row_properties = new_row._tr.get_or_add_trPr()
        row_properties.append(OxmlElement('w:cantSplit'))
        cells = new_row.cells
        for col_index, value in enumerate(row):
            set_cell_text(cells[col_index], value, size=font_size)
            if row_index % 2 == 1:
                shade(cells[col_index], SURFACE_HEX)
    if widths:
        for row in table.rows:
            for index, width in enumerate(widths):
                row.cells[index].width = Inches(width)
    doc.add_paragraph()
    return table


def add_bullets(doc, items):
    for item in items:
        doc.add_paragraph(item, style='List Bullet')


def add_steps(doc, steps):
    add_table(doc, ['Paso', 'Qué hace el usuario', 'Resultado'], steps, widths=[0.55, 3.9, 2.55])


def add_callout(doc, title, text, fill=ACCENT_SOFT_HEX):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = table.cell(0, 0)
    shade(cell, fill)
    cell.text = ''
    paragraph = cell.paragraphs[0]
    run = paragraph.add_run(title + ' ')
    run.bold = True
    run.font.color.rgb = PRIMARY_DARK
    run.font.size = Pt(9.5)
    run2 = paragraph.add_run(text)
    run2.font.size = Pt(9.2)
    run2.font.color.rgb = PRIMARY_DARK
    doc.add_paragraph()


def add_capture(doc, filename, caption):
    path = CAPTURAS / filename
    if not path.exists():
        raise FileNotFoundError(f'No existe la captura: {path}')
    picture_paragraph = doc.add_paragraph()
    picture_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    picture_paragraph.paragraph_format.keep_with_next = True
    picture_paragraph.add_run().add_picture(str(path), width=Inches(6.35))
    caption_paragraph = doc.add_paragraph(caption)
    caption_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    caption_paragraph.paragraph_format.space_after = Pt(10)
    for run in caption_paragraph.runs:
        run.italic = True
        run.font.size = Pt(8.5)
        run.font.color.rgb = MUTED


def add_page_field(paragraph, field):
    run = paragraph.add_run()
    begin = OxmlElement('w:fldChar')
    begin.set(qn('w:fldCharType'), 'begin')
    instruction = OxmlElement('w:instrText')
    instruction.set(qn('xml:space'), 'preserve')
    instruction.text = f' {field} '
    end = OxmlElement('w:fldChar')
    end.set(qn('w:fldCharType'), 'end')
    run._r.append(begin)
    run._r.append(instruction)
    run._r.append(end)


def configure_document(doc, module, audience, intro):
    section = doc.sections[0]
    section.top_margin = Cm(2)
    section.bottom_margin = Cm(1.9)
    section.left_margin = Cm(2.15)
    section.right_margin = Cm(2.15)
    section.header_distance = Cm(0.8)
    section.footer_distance = Cm(0.8)
    section.different_first_page_header_footer = True

    styles = doc.styles
    normal = styles['Normal']
    normal.font.name = 'Calibri'
    normal.font.size = Pt(10.5)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.08

    for name, size, color, before, after in [
        ('Title', 34, PRIMARY_DARK, 0, 6),
        ('Heading 1', 17, PRIMARY_DARK, 16, 6),
        ('Heading 2', 13, PRIMARY, 11, 4),
        ('Heading 3', 11, PRIMARY, 8, 3),
    ]:
        style = styles[name]
        style.font.name = 'Calibri'
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = color
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        if name.startswith('Heading'):
            style.paragraph_format.keep_with_next = True

    header = section.header
    paragraph = header.paragraphs[0]
    paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = paragraph.add_run(f'AquaChile  |  Guía de uso · {module}')
    run.font.size = Pt(8)
    run.font.color.rgb = MUTED

    footer = section.footer
    paragraph = footer.paragraphs[0]
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run('AquaSeleccion · Documento de uso interno  |  Página ')
    run.font.size = Pt(8)
    run.font.color.rgb = MUTED
    add_page_field(paragraph, 'PAGE')
    run = paragraph.add_run(' de ')
    run.font.size = Pt(8)
    run.font.color.rgb = MUTED
    add_page_field(paragraph, 'NUMPAGES')

    return section


def add_cover(doc, module, audience, summary):
    section = doc.sections[0]
    if LOGO_PNG.exists():
        doc.add_picture(str(LOGO_PNG), width=Inches(1.45))
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(55)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run('AQUACHILE  ·  TALENTO Y SELECCIÓN')
    run.font.size = Pt(9)
    run.font.bold = True
    run.font.color.rgb = ACCENT
    run.font.name = 'Calibri'

    p = doc.add_paragraph(style='Title')
    p.add_run('Guía de uso')
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(18)
    run = p.add_run(module)
    run.font.size = Pt(20)
    run.font.bold = True
    run.font.color.rgb = PRIMARY

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(20)
    run = p.add_run(summary)
    run.font.size = Pt(11.5)
    run.font.color.rgb = MUTED

    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    shade(table.cell(0, 0), PRIMARY_HEX)
    cell = table.cell(0, 0)
    cell.text = ''
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(14)
    run = p.add_run('Guía práctica para operar AquaSeleccion')
    run.font.size = Pt(12)
    run.font.bold = True
    run.font.color.rgb = WHITE
    doc.add_paragraph()

    add_table(
        doc,
        ['Dato', 'Detalle'],
        [
            ('Dirigida a', audience),
            ('Módulo', module),
            ('Versión', '1.0 · Diciembre 2026'),
            ('Incluye', 'Flujo completo, estados, seguridad, buenas prácticas y soporte'),
        ],
        widths=[1.25, 5.75],
    )
    add_callout(
        doc,
        'Uso de esta guía:',
        'Los ejemplos y cuentas de este documento son de demostración. No compartas credenciales ni datos personales fuera de los canales autorizados.',
    )
    doc.add_page_break()


def add_contents(doc, titles):
    doc.add_heading('Contenido', level=1)
    for index, title in enumerate(titles, start=1):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Cm(0.15)
        p.paragraph_format.space_after = Pt(4)
        run = p.add_run(f'{index:02d}  ')
        run.bold = True
        run.font.color.rgb = ACCENT
        p.add_run(title)
    doc.add_page_break()


def add_access(doc, role_name):
    doc.add_heading('Acceso y seguridad de la sesión', level=1)
    add_steps(
        doc,
        [
            ('1', 'Abre la URL del entorno y dirígete a “Acceso funcionarios”.', 'Se muestra el formulario de inicio de sesión.'),
            ('2', 'Ingresa tu correo institucional y contraseña.', 'El sistema valida el usuario y su rol activo.'),
            ('3', 'Pulsa “Iniciar sesión”.', 'Entras al módulo correspondiente a tu rol.'),
            ('4', 'Al terminar, cierra sesión desde el menú superior.', 'La sesión y los tokens locales se cierran.'),
        ],
    )
    add_callout(
        doc,
        'Importante:',
        'Cada cuenta tiene un rol. Si no ves un módulo, tu usuario no tiene ese permiso; solicita apoyo al Administrador o a Soporte TI. No compartas claves ni dejes sesiones abiertas en equipos compartidos.',
    )
    doc.add_paragraph(
        'La plataforma combina autenticación JWT para los servicios REST y sesión PHP para los módulos heredados. '
        'Esta división es transparente para el usuario: solo debes iniciar sesión una vez y navegar desde el menú.'
    )
    add_bullets(
        doc,
        [
            'Usa una contraseña personal y no la reutilices en otros servicios.',
            'El botón de ojo del campo contraseña permite mostrar u ocultar lo que escribes.',
            'Si olvidaste tu contraseña, contacta al equipo de Personas o Soporte TI; no existe autoservicio de recuperación.',
            'Los CV, transcripciones y carpetas de postulación son privados: no los descargues ni reenvíes fuera de los canales autorizados.',
        ],
    )


def add_flow(doc, role_context=''):
    doc.add_heading('Flujo general de la aplicación', level=1)
    doc.add_paragraph(
        'AquaSeleccion conecta el portal público de ofertas con el proceso interno de evaluación psicolaboral. '
        + (role_context + ' ' if role_context else '')
        + 'El registro de cada acción queda en el historial y la decisión final es siempre humana.'
    )
    add_table(
        doc,
        ['Etapa', 'Responsable', 'Qué ocurre'],
        [
            ('1. Publicación', 'Administrador', 'Se crea la oferta y se publica en el portal cuando está vigente.'),
            ('2. Postulación', 'Postulante', 'El postulante revisa ofertas, se postula y adjunta su CV.'),
            ('3. Registro', 'Sistema', 'Se crea el candidato, el código de seguimiento y la carpeta privada.'),
            ('4. Asignación', 'Analista', 'Revisa el candidato, crea la solicitud y asigna un Evaluador.'),
            ('5. Entrevista', 'Evaluador', 'Agenda Meet, realiza la entrevista con consentimiento y transcribe.'),
            ('6. Evaluación', 'Evaluador', 'Completa observaciones y resultado; envía la evaluación a Jefatura.'),
            ('7. Decisión', 'Jefatura', 'Revisa evidencia, transcripción y resumen de apoyo; acepta o rechaza.'),
            ('8. Cierre', 'Sistema', 'Notifica al postulante, actualiza el estado y conserva la auditoría.'),
        ],
        widths=[1.15, 1.15, 4.7],
    )
    add_bullets(
        doc,
        [
            'El flujo principal actual envía la evaluación del Evaluador directamente a Jefatura al finalizar. '
            'Los estados de revisión del Analista se conservan para solicitudes que requieren revisión complementaria o que provienen de flujos anteriores.',
            'El resumen de IA no decide ni recomienda aceptación: organiza evidencia para que una persona revise.',
            'Las notificaciones al postulante, Analista, Evaluador y Jefatura se envían según la configuración de Resend.',
        ],
    )


def add_states(doc):
    doc.add_heading('Estados de una solicitud', level=1)
    add_table(
        doc,
        ['Estado', 'Significado', 'Quién actúa'],
        [
            ('pendiente', 'Solicitud creada y asignada al Evaluador; aún no se inicia.', 'Evaluador'),
            ('en_proceso', 'Borrador de evaluación en curso o entrevista en preparación.', 'Evaluador'),
            ('pendiente_analista', 'La evaluación requiere revisión complementaria del Analista.', 'Analista'),
            ('devuelta_evaluador', 'El Analista devolvió el caso para corrección o ampliación.', 'Evaluador'),
            ('aprobada_evaluador', 'El Analista aprobó la revisión complementaria.', 'Evaluador / Jefatura'),
            ('pendiente_jefatura', 'Evaluación enviada y bloqueada para decisión final.', 'Jefatura'),
            ('seleccionado', 'Jefatura aceptó al postulante; estado final.', 'Sistema'),
            ('rechazado', 'Jefatura rechazó al postulante; estado final.', 'Sistema'),
            ('rechazada_analista', 'El Analista descartó la continuidad en revisión complementaria.', 'Sistema'),
        ],
        widths=[1.35, 3.55, 2.1],
    )
    add_callout(
        doc,
        'Estados terminales:',
        '“seleccionado” y “rechazado” cierran el proceso principal. Cualquier cambio posterior debe gestionarse por Soporte TI y queda en auditoría.',
    )


def add_security(doc):
    doc.add_heading('Seguridad, privacidad y revisión humana', level=1)
    add_bullets(
        doc,
        [
            'Principio de mínimo privilegio: cada rol ve solo los módulos y acciones autorizadas.',
            'Los CV y documentos de postulación se almacenan en una carpeta privada; el acceso directo a uploads está bloqueado.',
            'Las transcripciones y audios son evidencia sensible. No deben copiarse a correos personales ni dispositivos externos.',
            'El análisis de IA es una ayuda de lectura y transcripción; no reemplaza la entrevista ni la decisión humana.',
            'Toda decisión de Jefatura exige observaciones y queda registrada en el historial.',
            'Los correos transaccionales pueden fallar por configuración del proveedor; la acción de negocio ya guardada no se revierte automáticamente.',
            'En demostraciones se usan datos ficticios; no ingreses información real de personas fuera del entorno autorizado.',
        ],
    )


def add_faq(doc, items):
    doc.add_heading('Preguntas frecuentes y solución de problemas', level=1)
    for question, answer in items:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(2)
        run = p.add_run(question)
        run.bold = True
        run.font.color.rgb = PRIMARY_DARK
        p2 = doc.add_paragraph(answer)
        p2.paragraph_format.left_indent = Cm(0.25)
        p2.paragraph_format.space_after = Pt(8)


def add_support(doc, module):
    doc.add_heading('Soporte y cierre', level=1)
    doc.add_paragraph(
        f'Si una pantalla de {module} no responde o muestra un error, registra la hora, el usuario, la acción realizada y el mensaje visible. '
        'Envía esa información al equipo de Personas o a Soporte TI por el canal definido para el proyecto. '
        'No adjuntes CV, audios ni transcripciones si el canal no es seguro.'
    )
    add_callout(
        doc,
        'Descarga de esta guía:',
        'En el panel o pantalla inicial de tu rol encontrarás el botón “Guía de uso”. También puedes descargar el documento desde el portal público de ofertas.',
    )


def finish_document(doc, module, audience, summary, contents_titles, faq_items, build_body):
    configure_document(doc, module, audience, summary)
    add_cover(doc, module, audience, summary)
    add_contents(doc, contents_titles)
    build_body(doc)
    add_faq(doc, faq_items)
    add_support(doc, module)
    doc.core_properties.title = f'Guía de uso - {module}'
    doc.core_properties.subject = 'AquaSeleccion'
    doc.core_properties.author = 'AquaChile · Talento y Selección'
    filename = f'Guia_uso_{unicodedata.normalize("NFKD", module).encode("ascii", "ignore").decode().replace(" ", "_").replace("·", "").replace("/", "_")}.docx'
    path = OUT / filename
    doc.save(path)
    return path


def guide_admin():
    doc = Document()
    titles = [
        'Acceso y panel general',
        'Gestión de ofertas laborales',
        'Candidatos y postulaciones internas',
        'Usuarios y roles',
        'Historial y auditoría',
        'Flujo general de la aplicación',
        'Estados de una solicitud',
        'Seguridad, privacidad y revisión humana',
        'Preguntas frecuentes y soporte',
    ]

    def body(document):
        add_access(document, 'Administrador')
        document.add_heading('Panel general', level=1)
        document.add_paragraph(
            'El Dashboard concentra indicadores de candidatos, solicitudes, usuarios y distribución por estado. '
            'Desde las tarjetas se accede a las operaciones diarias y se puede descargar esta guía.'
        )
        add_bullets(
            document,
            [
                'Revisa solicitudes recientes, estados y actividad del sistema.',
                'Usa “Actualizar” después de cambios de otros usuarios.',
                'El total de solicitudes incluye todos los estados; los rechazados se agrupan como finalizados.',
                'Ver historial y auditoría permite reconstruir una decisión o asignación.',
            ],
        )
        add_callout(document, 'Guía de uso:', 'El botón “Guía de uso” del Dashboard descarga el documento de Administrador en formato Word.')
        add_capture(
            document,
            'admin_dashboard.png',
            'Figura 1. Dashboard del Administrador con indicadores, solicitudes recientes y acceso a la guía de uso.',
        )

        document.add_heading('Gestión de ofertas laborales', level=1)
        document.add_paragraph(
            'El módulo Ofertas laborales publica y mantiene las vacantes que aparecen en el portal público. '
            'Cada oferta tiene título, cargo, familia, ubicación, modalidad, fechas, vacantes, requisitos, funciones, beneficios y rango salarial.'
        )
        add_steps(
            document,
            [
                ('1', 'Abre Ofertas laborales y pulsa “Nueva oferta”.', 'Se abre el formulario de creación.'),
                ('2', 'Completa datos y selecciona cargo y familia.', 'La oferta queda en borrador.'),
                ('3', 'Revisa y pulsa “Guardar oferta”.', 'La oferta aparece en la tabla administrativa.'),
                ('4', 'Pulsa “Publicar” cuando esté lista.', 'Pasa al portal público si la fecha de publicación ya llegó y no está cerrada.'),
                ('5', 'Edita, despublica o cierra según corresponda.', 'El portal refleja el estado actualizado.'),
            ],
        )
        add_bullets(
            document,
            [
                'El portal público muestra las ofertas publicadas, vigentes y con fecha de publicación cumplida.',
                'El orden es por publicación más reciente; si coinciden, por creación e ID más nuevos.',
                'El portal pagina de 4 en 4 ofertas y ofrece filtros por texto, modalidad y ubicación.',
                'Una oferta cerrada no aparece en el portal, aunque su historial se conserva.',
            ],
        )

        add_capture(
            document,
            'admin_ofertas.png',
            'Figura 2. Gestión de ofertas laborales con estados, búsqueda y acciones de publicación.',
        )

        document.add_heading('Candidatos y postulaciones internas', level=1)
        document.add_paragraph(
            'Candidatos reúne postulaciones recibidas y permite revisar antecedentes, origen, cargo, estado, CV y datos de contacto. '
            'También permite crear postulaciones internas de trabajadores mediante el buscador de trabajadores.'
        )
        add_bullets(
            document,
            [
                'Las postulaciones externas llegan desde el portal público con código de seguimiento.',
                'Las postulaciones internas se asocian a un trabajador de la empresa y al cargo solicitado.',
                'Usa el buscador para evitar duplicar un trabajador ya registrado.',
                'La carpeta privada de una postulación contiene el CV y los documentos que agregue el proceso; solo se consulta autenticado.',
            ],
        )

        add_capture(
            document,
            'admin_candidatos.png',
            'Figura 3. Bandeja de candidatos con origen, cargo, estado y acceso al currículum.',
        )

        document.add_heading('Usuarios y roles', level=1)
        document.add_paragraph(
            'Usuarios del sistema administra cuentas, datos personales, rol y estado activo. Los roles disponibles son Administrador, Analista, Evaluador y Jefatura.'
        )
        add_table(
            document,
            ['Rol', 'Uso principal', 'Acceso'],
            [
                ('Administrador', 'Configuración, ofertas, usuarios, candidatos e historial.', 'Todos los módulos administrativos.'),
                ('Analista', 'Revisión de candidatos, solicitudes y evaluación complementaria.', 'Módulo Analista.'),
                ('Evaluador', 'Entrevistas, transcripción, evaluación y envío a Jefatura.', 'Módulo Evaluador.'),
                ('Jefatura', 'Decisión final sobre postulantes pendientes.', 'Postulantes, usuarios e historial.'),
            ],
            widths=[1.1, 3.35, 2.55],
        )
        add_bullets(
            document,
            [
                'Crea usuarios con correo institucional y contraseña temporal segura.',
                'Desactiva en lugar de eliminar cuando sea posible, para conservar trazabilidad.',
                'Verifica el rol antes de guardar: define exactamente qué módulos verá la persona.',
                'No entregues credenciales por canales públicos.',
            ],
        )

        document.add_heading('Historial y auditoría', level=1)
        document.add_paragraph(
            'Historial de solicitudes registra creación, asignaciones, cambios de estado, decisiones y observaciones. '
            'Es la fuente para reconstruir qué ocurrió y quién lo hizo.'
        )
        add_bullets(
            document,
            [
                'Filtra por solicitud, usuario o fecha para investigar un caso.',
                'No modifiques datos para ocultar una acción; registra una nueva gestión.',
                'Los estados finales y las decisiones de Jefatura deben conservar sus observaciones.',
            ],
        )
        add_flow(document, 'Como Administrador, tu rol supervisa y da soporte a este flujo completo.')
        add_states(document)
        add_security(document)

    faq = [
        ('¿Por qué una oferta publicada no aparece en el portal?', 'Revisa fecha de publicación, fecha de cierre y estado. El portal solo muestra ofertas publicadas, vigentes y cuya fecha de publicación ya llegó.'),
        ('¿Por qué no puedo ver un candidato?', 'Puede tener una solicitud activa, estar fuera de los filtros o requerir un permiso distinto. Revisa el estado y el rol con el que iniciaste sesión.'),
        ('¿Qué hago si un correo no se envió?', 'La acción principal ya pudo guardarse. Revisa la configuración de Resend y registra el caso para Soporte TI; no repitas la operación sin verificar el estado.'),
        ('¿Puedo eliminar una solicitud?', 'La eliminación está reservada a solicitudes no enviadas y conserva auditoría. Una evaluación cerrada no debe modificarse.'),
        ('¿Dónde descargo esta guía?', 'Desde el botón “Guía de uso” del Dashboard de Administrador.'),
    ]
    return finish_document(
        doc, 'Administrador', 'Equipo administrador de AquaChile', 'Cómo configurar y supervisar AquaSeleccion de principio a fin.', titles, faq, body
    )


def guide_analyst():
    doc = Document()
    titles = [
        'Acceso y bandeja de solicitudes',
        'Candidatos y postulaciones',
        'Crear y asignar una solicitud',
        'Detalle, seguimiento y revisión',
        'Flujo general de la aplicación',
        'Estados de una solicitud',
        'Seguridad, privacidad y revisión humana',
        'Preguntas frecuentes y soporte',
    ]

    def body(document):
        add_access(document, 'Analista')
        document.add_heading('Mi bandeja de solicitudes', level=1)
        document.add_paragraph(
            'Al iniciar sesión entras a Solicitudes de evaluación. La bandeja muestra primero el total registrado y luego los resultados visibles según los filtros. '
            'La tabla se pagina con 5 solicitudes por página para mantenerla legible.'
        )
        add_bullets(
            document,
            [
                'Filtra por estado, texto, cargo, evaluador o fecha.',
                'Usa “Limpiar filtros” para volver al listado completo.',
                'El paginador muestra “Mostrando X–Y de Z visibles · Página A de B”.',
                'Cada fila permite ver el CV, abrir el detalle o eliminar una solicitud no enviada.',
            ],
        )
        add_steps(
            document,
            [
                ('1', 'Revisa la bandeja y aplica filtros.', 'Se acotan las solicitudes visibles.'),
                ('2', 'Abre el detalle de una solicitud.', 'Ves candidato, cargo, evaluador, prioridad, estado y acciones.'),
                ('3', 'Cambia de página si necesitas revisar más casos.', 'La tabla muestra 5 registros por página.'),
                ('4', 'Revisa la sección de revisión complementaria cuando corresponda.', 'Puedes aprobar, devolver o rechazar con observaciones.'),
            ],
        )
        add_capture(
            document,
            'analista_solicitudes.png',
            'Figura 1. Bandeja del Analista con filtros, contador y paginación de 5 solicitudes por página.',
        )

        document.add_heading('Candidatos y postulaciones', level=1)
        document.add_paragraph(
            'Candidatos muestra las postulaciones recibidas, su origen externo o interno, cargo, fecha, estado, CV y la solicitud más reciente. '
            'Desde aquí se identifica qué personas están disponibles para crear una nueva solicitud.'
        )
        add_bullets(
            document,
            [
                'El origen externo proviene del portal público; el interno se asocia a un trabajador.',
                'El código de seguimiento identifica una postulación pública y su carpeta privada.',
                'Un candidato con solicitud activa no debe recibir otra hasta que el proceso anterior cierre.',
                'El CV se abre en un visor seguro dentro de la plataforma.',
            ],
        )
        document.add_heading('Crear y asignar una solicitud', level=1)
        document.add_paragraph(
            'Una solicitud de evaluación conecta un candidato con un Evaluador responsable. Al crearla se registra la prioridad y las observaciones para el Evaluador, '
            'se agenda la evaluación en el calendario configurado y se notifica al Evaluador.'
        )
        add_steps(
            document,
            [
                ('1', 'En Nueva solicitud, selecciona el candidato.', 'Se muestra su cargo, origen y estado.'),
                ('2', 'Asigna un Evaluador activo.', 'El Evaluador queda como responsable del caso.'),
                ('3', 'Define prioridad alta, normal o baja.', 'La bandeja del Evaluador refleja la prioridad.'),
                ('4', 'Escribe observaciones para el Evaluador.', 'Se guardan como contexto del caso.'),
                ('5', 'Confirma la creación.', 'La solicitud queda pendiente y se envía la notificación.'),
            ],
        )
        add_callout(
            document,
            'Regla práctica:',
            'Antes de crear una solicitud, revisa que el candidato no tenga una evaluación pendiente o en proceso. El sistema bloquea duplicados activos, pero la revisión humana evita reprocesos.',
        )
        add_capture(
            document,
            'analista_nueva_solicitud.png',
            'Figura 2. Formulario de nueva solicitud con candidato, Evaluador, prioridad y observaciones.',
        )

        document.add_heading('Detalle, seguimiento y revisión', level=1)
        document.add_paragraph(
            'El detalle permite editar la asignación y las observaciones mientras la evaluación no haya sido enviada. Después del envío, el caso queda bloqueado para proteger la evidencia.'
        )
        add_bullets(
            document,
            [
                'La asignación se puede cambiar en estados pendiente o en proceso.',
                'Cada cambio queda en el historial con usuario, fecha y detalle.',
                'El Analista puede registrar una revisión complementaria: aprobar, devolver o rechazar.',
                'Para aprobar una revisión se exige evidencia de al menos 5 de las 7 preguntas y observaciones de al menos 20 caracteres.',
            ],
        )
        add_flow(document, 'Como Analista, tu responsabilidad es preparar el caso y asegurar que llegue al Evaluador correcto.')
        add_states(document)
        add_security(document)

    faq = [
        ('¿Por qué veo “3 solicitudes registradas” y solo 2 visibles?', 'El primer número es el total de la bandeja; el segundo es el resultado de los filtros activos. Aclaramos el contador para diferenciar ambos totales.'),
        ('¿Cuántas solicitudes muestra la tabla?', 'Cinco por página. Usa los controles del paginador para avanzar o retroceder.'),
        ('¿Puedo cambiar de evaluador?', 'Sí, mientras la solicitud esté pendiente o en proceso. Cuando el Evaluador envía la evaluación, la edición queda bloqueada.'),
        ('¿Qué pasa si un candidato ya tiene una solicitud activa?', 'El sistema rechaza la creación de otra solicitud activa para evitar duplicados.'),
        ('¿Dónde descargo esta guía?', 'Desde el botón “Guía de uso” de la pantalla inicial de tu módulo Analista.'),
    ]
    return finish_document(
        doc, 'Analista', 'Analistas de Reclutamiento y Personas', 'Cómo revisar candidatos, crear solicitudes y acompañar el proceso de evaluación.', titles, faq, body
    )


def guide_evaluator():
    doc = Document()
    titles = [
        'Acceso y mis solicitudes',
        'Preparar la entrevista y Google Meet',
        'Entrevista, consentimiento y transcripción',
        'Evaluación psicolaboral',
        'Guardar, finalizar y enviar a Jefatura',
        'Flujo general de la aplicación',
        'Estados de una solicitud',
        'Seguridad, privacidad y revisión humana',
        'Preguntas frecuentes y soporte',
    ]

    def body(document):
        add_access(document, 'Evaluador')
        document.add_heading('Mis solicitudes asignadas', level=1)
        document.add_paragraph(
            'Al entrar ves las solicitudes asignadas a tu usuario. Puedes filtrar por estado y revisar tarjetas de resumen: pendientes, en proceso, finalizadas y total.'
        )
        add_bullets(
            document,
            [
                'Abre una solicitud para revisar antecedentes y comenzar la evaluación.',
                'Usa “Actualizar” si otro usuario cambió el estado.',
                'La prioridad y las observaciones del Analista aparecen en el detalle.',
                'Solo ves las solicitudes asignadas a tu cuenta; no intentes abrir casos de otros Evaluadores.',
            ],
        )
        add_capture(
            document,
            'evaluador_mis_solicitudes.png',
            'Figura 1. Bandeja del Evaluador con solicitudes asignadas, filtros y contadores por estado.',
        )

        document.add_heading('Preparar la entrevista y Google Meet', level=1)
        document.add_paragraph(
            'La sección “Invitación a Google Meet” permite conectar la cuenta Google del Evaluador y crear una reunión en Calendar con invitados. '
            'El sistema guarda el ID del evento, el enlace, la fecha, la hora y el estado de la reserva.'
        )
        add_steps(
            document,
            [
                ('1', 'Conecta o reconecta tu cuenta Google.', 'Google solicita permisos de correo y Calendar.'),
                ('2', 'Elige fecha y hora de la entrevista.', 'La reunión se agenda en la zona horaria de Chile.'),
                ('3', 'Pulsa “Crear Meet y enviar invitación”.', 'Se crea el evento con enlace Meet e invitados.'),
                ('4', 'Si necesitas cambiar el horario, edita fecha/hora y pulsa “Reprogramar Meet”.', 'Se actualiza el evento y se reenvía la invitación.'),
                ('5', 'Verifica el enlace y las respuestas en Calendar.', 'El postulante y el Evaluador reciben la invitación.'),
            ],
        )
        add_callout(
            document,
            'Antes de usar Meet:',
            'La cuenta Google debe tener habilitada Google Calendar API y el consentimiento debe incluir el permiso calendar.events. Si el enlace no se genera, reconecta Google y verifica esos permisos.',
        )
        add_capture(
            document,
            'evaluador_meet.png',
            'Figura 2. Reserva automática de Google Meet y sección de evidencia de entrevista.',
        )

        document.add_heading('Entrevista, consentimiento y transcripción', level=1)
        document.add_paragraph(
            'La entrevista debe contar con consentimiento registrado. El módulo permite subir audio, transcribirlo con apoyo de IA, seleccionar la voz del postulante y revisar el texto antes de usarlo.'
        )
        add_bullets(
            document,
            [
                'Explica al postulante para qué se usará la información y obtén su consentimiento.',
                'Sube el audio permitido y ejecuta la transcripción.',
                'Selecciona el hablante que corresponde al postulante.',
                'Corrige nombres, muletillas y errores evidentes antes de finalizar.',
                'La transcripción es evidencia privada; no la compartas por canales informales.',
                'La IA apoya la transcripción y el análisis; no reemplaza tu juicio profesional.',
            ],
        )
        document.add_heading('Evaluación psicolaboral', level=1)
        document.add_paragraph(
            'Completa los datos de la evaluación, tus observaciones psicolaborales y el resultado: Apto, No Apto o Con observaciones. '
            'Las observaciones deben tener entre 20 y 250 caracteres para poder finalizar; el comentario de entrevista y el cargo actual son opcionales.'
        )
        add_bullets(
            document,
            [
                'Revisa la ficha del postulante y el currículum antes de concluir.',
                'Distingue hechos observados de interpretaciones.',
                'Si usas las preguntas sugeridas por IA, verifica su pertinencia y no las copies sin analizarlas.',
                'Puedes guardar un borrador en cualquier momento; quedará en estado en proceso.',
                'Al finalizar, la evaluación se envía a Jefatura y los cambios quedan bloqueados.',
            ],
        )
        add_capture(
            document,
            'evaluador_evaluacion.png',
            'Figura 3. Formulario de evaluación psicolaboral con ficha del postulante y datos de la evaluación.',
        )

        document.add_heading('Guardar, finalizar y enviar a Jefatura', level=1)
        add_steps(
            document,
            [
                ('1', 'Pulsa “Guardar borrador”.', 'El estado pasa a en proceso y puedes continuar después.'),
                ('2', 'Completa todos los campos obligatorios.', 'El sistema valida la transcripción y las observaciones.'),
                ('3', 'Pulsa “Finalizar y enviar a Jefatura”.', 'Se pide confirmación de la acción.'),
                ('4', 'Confirma el envío.', 'La solicitud pasa a pendiente de Jefatura y se notifica.'),
                ('5', 'Revisa el mensaje de cierre.', 'La evaluación queda bloqueada para edición.'),
            ],
        )
        add_flow(document, 'Como Evaluador, tu rol produce la evidencia que revisará Jefatura.')
        add_states(document)
        add_security(document)

    faq = [
        ('¿Por qué no puedo finalizar?', 'Revisa que exista consentimiento, transcripción con hablante seleccionado, observaciones de al menos 20 caracteres y resultado seleccionado.'),
        ('¿Puedo editar después de enviar a Jefatura?', 'No. El envío bloquea el caso para proteger la evidencia. Si necesitas corregir, contacta al Analista o a Soporte TI.'),
        ('¿Por qué falla Google Meet?', 'La cuenta debe estar conectada, con Calendar API habilitada y scope calendar.events autorizado. Reconecta Google y revisa la fecha futura.'),
        ('¿La IA decide el resultado?', 'No. La IA apoya transcripción y organización de evidencia; la decisión es humana.'),
        ('¿Dónde descargo esta guía?', 'Desde el botón “Guía de uso” de la pantalla inicial del módulo Evaluador.'),
    ]
    return finish_document(
        doc, 'Evaluador', 'Psicólogos y Evaluadores de AquaSeleccion', 'Cómo preparar la entrevista, registrar evidencia y completar la evaluación psicolaboral.', titles, faq, body
    )


def guide_jefatura():
    doc = Document()
    titles = [
        'Acceso y postulantes pendientes',
        'Revisar el detalle de una evaluación',
        'Decidir la selección final',
        'Seguimiento, usuarios e historial',
        'Flujo general de la aplicación',
        'Estados de una solicitud',
        'Seguridad, privacidad y revisión humana',
        'Preguntas frecuentes y soporte',
    ]

    def body(document):
        add_access(document, 'Jefatura')
        document.add_heading('Postulantes pendientes', level=1)
        document.add_paragraph(
            'El módulo Jefatura muestra las evaluaciones enviadas por el Evaluador que están pendientes de decisión final. '
            'Puedes buscar y filtrar para ubicar un caso por candidato, cargo o código de solicitud.'
        )
        add_bullets(
            document,
            [
                'La bandeja se pagina para mantener la revisión ordenada.',
                'El botón de ojo abre el detalle de la evaluación, la transcripción y el resumen de apoyo.',
                'El estado pendiente de Jefatura indica que el Evaluador ya envió su evaluación.',
                'Usa “Actualizar” si el Evaluador acaba de enviar un caso.',
            ],
        )
        add_capture(
            document,
            'jefatura_resoluciones.png',
            'Figura 1. Bandeja de Jefatura con postulantes pendientes, búsqueda y acción Revisar.',
        )

        document.add_heading('Revisar el detalle de una evaluación', level=1)
        document.add_paragraph(
            'El detalle reúne los antecedentes del postulante, el resultado del Evaluador, las observaciones, la transcripción y el resumen ejecutivo generado con IA. '
            'El resumen organiza fortalezas, brechas, puntos a verificar e información faltante; no recomienda aceptar ni rechazar.'
        )
        add_bullets(
            document,
            [
                'Lee primero la ficha del candidato y el resultado del Evaluador.',
                'Revisa las observaciones antes de apoyarte en el resumen.',
                'Si usas “Generar resumen con IA”, contrasta cada afirmación con la transcripción.',
                'Puedes leer la transcripción completa dentro del detalle.',
                'Si falta evidencia o hay contradicciones, no decidas todavía; solicita aclaración al equipo.',
            ],
        )
        add_callout(
            document,
            'Revisión humana:',
            'La decisión es tuya. El resumen de IA es una ayuda de lectura y no reemplaza la evidencia de la entrevista.',
        )
        document.add_heading('Decidir la selección final', level=1)
        add_steps(
            document,
            [
                ('1', 'Selecciona al postulante en la bandeja.', 'Se abre el detalle del caso.'),
                ('2', 'Revisa evaluación, resumen y transcripción.', 'Formas tu juicio con evidencia.'),
                ('3', 'Pulsa “Aceptar postulante” o “Rechazar postulante”.', 'Se abre el formulario de decisión.'),
                ('4', 'Escribe observaciones de al menos 10 caracteres.', 'La decisión queda documentada.'),
                ('5', 'Confirma.', 'El estado final queda seleccionado o rechazado y se envía el correo al postulante.'),
            ],
        )
        add_bullets(
            document,
            [
                'La decisión final es irreversible desde la interfaz. Si necesitas corregirla, contacta a Soporte TI.',
                'El correo al postulante puede fallar por configuración del proveedor; la decisión queda registrada igualmente.',
                'Cada decisión queda en el historial de auditoría con usuario, fecha y observaciones.',
            ],
        )
        document.add_heading('Seguimiento, usuarios e historial', level=1)
        document.add_paragraph(
            'Jefatura también puede consultar Usuarios e Historial y auditoría. El historial permite revisar qué ocurrió en un caso y cuándo.'
        )
        add_bullets(
            document,
            [
                'No modifiques usuarios ni roles sin autorización del Administrador.',
                'Usa el historial para verificar decisiones y cambios de estado.',
                'Los datos de postulación son privados; no los descargues fuera de los canales autorizados.',
            ],
        )
        add_flow(document, 'Como Jefatura, tu rol cierra el flujo con una decisión humana documentada.')
        add_states(document)
        add_security(document)

    faq = [
        ('¿Qué diferencia hay entre resumen de IA y decisión?', 'El resumen organiza evidencia; la decisión es humana, se registra con observaciones y notifica al postulante.'),
        ('¿Puedo cambiar una decisión final?', 'No desde la interfaz. Contacta a Soporte TI y se gestiona con trazabilidad excepcional.'),
        ('¿Por qué no veo un postulante?', 'Puede no estar pendiente de Jefatura, estar fuera de los filtros o haberse enviado recientemente. Actualiza la bandeja.'),
        ('¿El correo al postulante es obligatorio para decidir?', 'La decisión se guarda antes del correo. Si Resend falla, la decisión permanece y se registra el error para soporte.'),
        ('¿Dónde descargo esta guía?', 'Desde el botón “Guía de uso” de la pantalla inicial del módulo Jefatura.'),
    ]
    return finish_document(
        doc, 'Jefatura', 'Jefaturas que toman la decisión final', 'Cómo revisar evidencia y resolver postulantes pendientes de decisión final.', titles, faq, body
    )


def guide_portal():
    doc = Document()
    titles = [
        'Portal público de ofertas',
        'Cómo postular',
        'Código de seguimiento y privacidad',
        'Acceso funcionarios',
        'Flujo general de la aplicación',
        'Seguridad, privacidad y revisión humana',
        'Preguntas frecuentes y soporte',
    ]

    def body(document):
        document.add_heading('Portal público de ofertas', level=1)
        document.add_paragraph(
            'El portal público muestra las ofertas publicadas y vigentes de AquaChile. Puedes explorar sin iniciar sesión y postular por la oferta que te interese.'
        )
        add_bullets(
            document,
            [
                'Las ofertas se ordenan por publicación más reciente.',
                'La página muestra 4 ofertas por página y permite navegar entre páginas.',
                'Puedes buscar por cargo, familia, ubicación o palabra clave.',
                'Puedes filtrar por modalidad y ubicación; usa “Limpiar filtros” para volver al listado.',
                'Cada tarjeta detalla cargo, vacantes, fecha de cierre, rango salarial, requisitos, funciones y beneficios.',
            ],
        )
        add_capture(
            document,
            'portal_ofertas.png',
            'Figura 1. Portal público de ofertas con filtros, orden por publicación reciente y tarjetas de vacantes.',
        )

        document.add_heading('Cómo postular', level=1)
        add_steps(
            document,
            [
                ('1', 'Abre una oferta y pulsa “Postular”.', 'Se abre el formulario con la oferta preseleccionada.'),
                ('2', 'Completa tus datos personales y de contacto.', 'El formulario valida los campos obligatorios.'),
                ('3', 'Revisa el cargo y familia asociados a la oferta.', 'La postulación queda vinculada a la vacante correcta.'),
                ('4', 'Adjunta tu CV en PDF o Word y autoriza el tratamiento de datos.', 'El archivo se valida antes de enviar.'),
                ('5', 'Pulsa “Enviar postulación”.', 'Recibes el código de seguimiento y la confirmación.'),
            ],
        )
        add_callout(
            document,
            'Importante:',
            'Adjunta un solo currículum actualizado y verificable. Si la oferta no está disponible o ya cerró, el formulario te avisará y podrás elegir otra.',
        )
        add_capture(
            document,
            'portal_postular.png',
            'Figura 2. Formulario público de postulación asociado a una oferta laboral.',
        )

        document.add_heading('Código de seguimiento y privacidad', level=1)
        document.add_paragraph(
            'Cada postulación recibe un código único con formato AQ-fecha. El código identifica tu proceso y permite consultar con el equipo de Personas. '
            'Tu CV y los documentos asociados se guardan en una carpeta privada, separada por postulación.'
        )
        add_bullets(
            document,
            [
                'Guarda tu código de seguimiento en un lugar seguro.',
                'La confirmación se envía al correo que registraste.',
                'El equipo de Personas revisa los antecedentes; no hay una decisión automática por IA en el portal público.',
                'Si necesitas actualizar datos o tienes dudas, contacta al equipo de Personas indicando tu código.',
            ],
        )
        document.add_heading('Acceso funcionarios', level=1)
        document.add_paragraph(
            'Si trabajas en AquaChile y tienes un rol asignado, usa “Acceso funcionarios” para iniciar sesión. '
            'El sistema te llevará al módulo que corresponda a tu rol.'
        )
        add_bullets(
            document,
            [
                'No uses el portal público para acceder a módulos internos.',
                'Las cuentas internas son creadas por el Administrador.',
                'Si olvidaste tu contraseña, contacta a Personas o Soporte TI.',
            ],
        )
        add_flow(document, 'Este es el recorrido que sigue una postulación desde el portal público.')
        add_security(document)

    faq = [
        ('¿Por qué no veo la oferta que busqué?', 'La oferta puede estar cerrada, despublicada o fuera de los filtros. Limpia los filtros y revisa la página.'),
        ('¿Cómo sé si mi postulación llegó?', 'Recibirás una confirmación con tu código de seguimiento. Guárdalo para consultas.'),
        ('¿Puedo postular dos veces a la misma oferta?', 'Evita duplicar postulaciones. Si necesitas corregir datos, contacta a Personas indicando tu código.'),
        ('¿Necesito crear una cuenta?', 'No. El portal público permite postular sin iniciar sesión.'),
        ('¿Dónde descargo esta guía?', 'Está disponible desde el portal de ofertas y desde el botón “Guía de uso” de tu módulo si eres funcionario.'),
    ]
    return finish_document(
        doc, 'Portal público', 'Postulantes y personas interesadas', 'Cómo explorar ofertas, postular y hacer seguimiento de una postulación.', titles, faq, body
    )


def validate(path):
    document = Document(path)
    text = '\n'.join(p.text for p in document.paragraphs)
    for required in ['Guía de uso', 'Contenido', 'Flujo general de la aplicación', 'Seguridad, privacidad y revisión humana']:
        if required not in text:
            raise RuntimeError(f'Falta contenido en {path.name}: {required}')
    print(f'OK {path.name} ({path.stat().st_size} bytes, {len(document.paragraphs)} párrafos)')


if __name__ == '__main__':
    paths = [
        guide_admin(),
        guide_analyst(),
        guide_evaluator(),
        guide_jefatura(),
        guide_portal(),
    ]
    for path in paths:
        validate(path)
    if LOGO_PNG.exists():
        LOGO_PNG.unlink()
