# Avance EFT 2026 — AquaSeleccion

Rama integrada: `main`.

## Implementado

- Backend Spring Boot con JWT, roles, OpenAPI/Swagger y CRUD REST.
- Proxy Vite `/api` y login del frontend con JWT + sesión PHP heredada.
- Ofertas laborales:
  - Tabla y migración `2026-12-15_ofertas.sql`.
  - CRUD administrativo.
  - Estados borrador, publicada, despublicada y cerrada.
  - Portal público `/ofertas` con búsqueda, filtros, paginación de 4 ofertas y orden por publicación más reciente.
  - Postulación pública asociada a una oferta.
- Carpeta privada por postulación:
  - Código de seguimiento único `AQ-...`.
  - Carpeta local privada protegida con `.htaccess`.
  - CV, transcripción e informe de evaluación.
  - Consulta y descarga autenticada del expediente.
- Google Calendar/Meet:
  - Scope `calendar.events`.
  - Evento con `conferenceData`, invitados y enlace Meet.
  - El evento invita al postulante; el Evaluador organiza desde su cuenta Google conectada.
  - Persistencia de evento, URL, fecha, hora y estado.
  - Reprogramación desde Evaluador.
  - Correo HTML de invitación con identidad AquaChile.
- Resend:
  - Confirmación al postulante externo.
  - Confirmación al postulante interno.
  - Notificación al Analista.
  - Asignación al Evaluador.
  - Resultado de Jefatura.
- Google Drive:
  - Carpeta por postulación con el nombre completo del postulante.
  - CV almacenado dentro de la carpeta.
  - Subida mediante Apps Script; la respuesta del formulario no espera el proceso externo.
- IA con Gemini:
  - Transcripción consentida.
  - Análisis complementario y sugerencias.
  - Resumen ejecutivo para Jefatura.
  - Revisión humana obligatoria; la IA no decide.
- Tabla de solicitudes paginada en el Analista:
  - 5 solicitudes por página.
  - Controles de página compactos.
  - Contador de registros mostrados.
  - Se retiró la vista Kanban.
- Guías de uso:
  - Un documento Word por rol y uno para el portal público.
  - Capturas reales de las pantallas.
  - Descarga desde el menú Guía de uso de cada módulo.
  - Descarga pública de la guía de postulación.
  - Endpoint con control de rol.
- Seguridad:
  - Uploads directos bloqueados.
  - Expediente solo para roles autorizados.
  - OAuth con `gmail.send` y `calendar.events`.
- Rendimiento de postulación:
  - La respuesta al formulario se envía después de guardar.
  - Drive y Resend continúan en segundo plano.
- UI:
  - Menú lateral fijo en escritorio.
  - Paginación con botones separados.
  - Guías con contenedores ordenados.
  - Formularios de usuario con bordes neutrales.

## Acciones necesarias antes de demostrar Calendar/Meet

1. En Google Cloud, habilitar **Google Calendar API** y **Gmail API**.
2. Agregar los scopes:
   ```text
   https://www.googleapis.com/auth/gmail.send
   https://www.googleapis.com/auth/calendar.events
   ```
3. En la aplicación, entrar como Evaluador y pulsar **Reconectar Google**.
4. Aceptar los permisos.
5. Probar **Crear Meet y enviar invitación**.

El token anterior solo tenía `gmail.send`; por eso hay que reconectar. El correo de login del Evaluador es ficticio en la demo; no se invita como asistente del calendario.

## Migraciones relevantes

```text
backend/sql/2026-12-15_google_oauth_state.sql
backend/sql/2026-12-15_trabajadores.sql
backend/sql/2026-12-15_ofertas.sql
backend/sql/2026-12-15_meet_reservas.sql
```

## Pendiente para completar toda la EFT

- Cobertura reproducible de al menos 85% de líneas por capa.
- Pruebas funcionales de Resend, Calendar/Meet y control de expediente.
- Panel de Jefatura con indicadores de entrevistas agendadas, carga por evaluador y atrasos.
- Simulación/documentación de Microsoft Entra ID.
- Tutorial guiado de primeros pasos.
- Informe técnico y registro de correcciones EA2/EA3/AquaChile.
- Despliegue público o instrucciones reproducibles para el entorno de evaluación.
- Evidencias de aportes individuales y empaquetado sin secretos.

## Comprobaciones realizadas

- Portal público de ofertas con filtros, paginación y orden por publicación reciente.
- Creación, publicación y eliminación de oferta temporal.
- Postulación pública con oferta:
  - Código de seguimiento.
  - Carpeta privada creada.
  - CV almacenado.
- Postulación interna:
  - Código, carpeta privada, CV y correo de confirmación.
- Confirmación Resend al postulante y notificación al Analista.
- Drive con carpeta del postulante y CV.
- `api/trabajadores` por JWT, roles 403, sesión y refresh JWT.
- Pruebas frontend: 31 archivos, 104 pruebas.
- Pruebas Spring: 5 pruebas de integración.
- Lint y build frontend correctos.
- PHP lint de los archivos modificados.
- Guías Word con capturas revisadas visualmente.
