# Avance EFT 2026 — AquaSeleccion

Rama de trabajo: `feature/spring-boot-rubrica`.

## Implementado en esta rama

- Backend Spring Boot con JWT, roles, OpenAPI/Swagger y CRUD REST.
- Proxy Vite `/api` y login del frontend con JWT + sesión PHP heredada.
- Ofertas laborales:
  - Tabla y migración `2026-12-15_ofertas.sql`.
  - CRUD administrativo.
  - Estados borrador, publicada, despublicada y cerrada.
  - Portal público `/ofertas` con búsqueda, filtro de modalidad, ubicación y detalle.
  - Postulación pública asociada a una oferta.
- Carpeta privada por postulación:
  - Código de seguimiento único `AQ-...`.
  - Carpeta local privada protegida con `.htaccess`.
  - CV al crear la postulación.
  - Transcripción e informe al evaluar.
  - Consulta y descarga autenticada del expediente.
- Google Calendar/Meet:
  - Scope `calendar.events`.
  - Evento con `conferenceData`, invitados y enlace Meet.
  - Persistencia de evento, URL, fecha, hora y estado.
  - Reproducción/reprogramación desde Evaluador.
  - Correo de invitación al postulante.
- Resend:
  - Confirmación al postulante con código de seguimiento.
  - Notificación al Analista.
  - Asignación al Evaluador.
  - Resultado de Jefatura.
- Tabla de solicitudes paginada en el Analista:
  - 5 solicitudes por pagina.
  - Controles de pagina compactos.
  - Contador de registros mostrados.
  - Se retiro la vista Kanban para evitar tableros demasiado extensos.
- Seguridad:
  - Uploads directos bloqueados.
  - Expediente solo para roles autorizados.

## Acciones necesarias antes de demostrar Calendar/Meet

1. En Google Cloud, habilitar **Google Calendar API**.
2. En la pantalla de consentimiento OAuth agregar el scope:
   ```text
   https://www.googleapis.com/auth/calendar.events
   ```
3. En la aplicación, entrar como Evaluador y pulsar **Reconectar Google**.
4. Aceptar el nuevo permiso.
5. Probar Crear Meet y confirmar que el evento aparece en Calendar con invitados y enlace.

El token anterior solo tenía `gmail.send`; por eso hay que reconectar.

## Migraciones aplicadas localmente

```text
backend/sql/2026-12-15_ofertas.sql
backend/sql/2026-12-15_meet_reservas.sql
```

## Pendiente para completar toda la EFT

- Cobertura reproducible de al menos 85% de líneas por capa.
- Pruebas funcionales de Resend, Calendar/Meet y control de expediente.
- Panel de Jefatura con indicadores de entrevistas agendadas, carga por evaluador y atrasos.
- Simulación/documentación de Microsoft Entra ID.
- Tutorial guiado de primeros pasos.
- Manual de usuario con capturas.
- Informe técnico y registro de correcciones EA2/EA3/AquaChile.
- Despliegue público o instrucciones reproducibles para el entorno de evaluación.
- Evidencias de aportes individuales y empaquetado sin secretos.

## Comprobaciones realizadas

- Portal público de ofertas: 5 ofertas publicadas, 1 borrador.
- Creación, publicación y eliminación de oferta temporal.
- Postulación pública con oferta:
  - Código de seguimiento.
  - Carpeta privada creada.
  - CV almacenado.
- Confirmación Resend al postulante y notificación al Analista.
- `api/trabajadores` por JWT, roles 403, sesión y refresh JWT.
- Pruebas frontend: 31 archivos, 104 pruebas.
- Pruebas Spring: 5 pruebas de integración.
- Lint y build frontend correctos.
- PHP lint de los archivos modificados.
