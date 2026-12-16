# AquaSeleccion

Sistema de Gestión de Evaluaciones Psicolaborales y Reclutamiento para **Empresas AquaChile S.A.**

Aplicación web para publicar ofertas laborales, recibir postulaciones externas e internas y gestionar el proceso de evaluación psicolaboral desde el portal público hasta la decisión final de Jefatura.

- **Versión:** `0.1.0` (MVP)
- **Repositorio:** https://github.com/DiegoDV16/AquaSeleccion
- **Rama principal:** `main`
- **Guías de uso:** [`backend/docs/guias/`](backend/docs/guias)
- **Avance EFT:** [`docs/EFT_IMPLEMENTACION.md`](docs/EFT_IMPLEMENTACION.md)
- **API Spring:** [`spring-backend/README.md`](spring-backend/README.md)

## Funcionalidades actuales

### Portal público de ofertas

- Listado público en `/ofertas`.
- Búsqueda por texto y filtros por modalidad y ubicación.
- Orden por fecha de publicación más reciente.
- Paginación de 4 ofertas por página.
- Detalle de requisitos, funciones, beneficios, vacantes y salario.
- Postulación pública asociada a una oferta.
- Confirmación con código de seguimiento y carpeta privada por postulación.

### Administrador

- Dashboard con indicadores de candidatos, solicitudes, usuarios y distribución por estado.
- Gestión de ofertas laborales: crear, editar, publicar, despublicar y cerrar.
- Candidatos y postulaciones internas.
- CRUD de usuarios y roles.
- Historial y auditoría.
- Descarga de guías de uso.

### Analista

- Bandeja de solicitudes con filtros y paginación de 5 registros por página.
- Candidatos, CV y postulaciones internas.
- Creación y asignación de solicitudes a Evaluadores.
- Edición de asignación, prioridad y observaciones mientras el Evaluador no haya enviado la evaluación.
- Revisión complementaria de entrevista cuando corresponde.
- Descarga de guía de uso.

### Evaluador

- Bandeja de solicitudes asignadas.
- Ficha del postulante y visualización del CV.
- Convocatoria y reserva de Google Meet con Calendar.
- Carga de audio/video con consentimiento.
- Transcripción con Gemini y revisión manual de la transcripción.
- Evaluación psicolaboral con observaciones y resultado.
- Guardado de borrador o envío directo a Jefatura.
- Reprogramación de la reunión de Meet.
- Descarga de guía de uso.

### Jefatura

- Bandeja de postulantes pendientes de decisión.
- Revisión de evaluación, transcripción y resumen ejecutivo con IA.
- Decisión final: aceptar o rechazar.
- Registro de observaciones y trazabilidad.
- Envío de correo con la decisión al postulante.
- Descarga de guía de uso.

### Autenticación y roles

- Login mediante correo institucional y contraseña.
- JWT para la API REST Spring:
  - Access token.
  - Refresh token.
  - Tokens almacenados en `sessionStorage`.
  - Envío mediante `Authorization: Bearer`.
- Sesión PHP para los módulos heredados.
- Rutas protegidas por rol.
- Roles: Administrador, Analista, Evaluador y Jefatura.

## Integraciones

### Google Drive

- El CV se envía mediante un Web App de Google Apps Script.
- Se crea una carpeta con el nombre completo del postulante.
- El archivo se almacena como `CV_<código>.<extensión>`.
- También se conserva una copia en la carpeta privada local del expediente.
- La carpeta local puede contener CV, transcripción e informe de evaluación.
- La carpeta de Drive se crea cuando la postulación incluye CV.

### Resend

Correos transaccionales:

- Confirmación de postulación externa.
- Confirmación de postulación interna.
- Nueva postulación al Analista.
- Asignación de solicitud al Evaluador.
- Decisión final de Jefatura al postulante.
- Invitaciones de Meet enviadas desde la cuenta Google conectada.

Las plantillas están en `backend/templates/emails/`. En pruebas se puede usar `test_recipient`; en producción debe quedar vacío para enviar a los correos reales.

### Google Calendar y Meet

- OAuth con scopes:
  - `openid`
  - `email`
  - `gmail.send`
  - `calendar.events`
- Creación de evento con `conferenceData`.
- Invitación al postulante.
- El Evaluador es el organizador mediante la cuenta Google conectada.
- Persistencia de ID de evento, URL de Meet, fecha, hora y estado.
- Reprogramación sobre el mismo evento.
- La agenda automática de solicitud utiliza la cuenta Google conectada del Evaluador.
- El correo de invitación a Meet usa una plantilla HTML con la identidad AquaChile.

### Gemini

- Transcripción de audio/video con consentimiento.
- Análisis complementario de entrevista y CV.
- Sugerencias de preguntas.
- Resumen ejecutivo para Jefatura.
- La IA no decide automáticamente; la revisión y decisión son humanas.

## Stack

| Componente | Tecnología |
| --- | --- |
| Frontend | React 18, Vite, Bootstrap 5 |
| API REST | Spring Boot 3.5.16, Spring Security, JWT, Spring Data JPA |
| API heredada | PHP 8.2, PDO, Apache |
| Base de datos | MySQL/MariaDB |
| Documentación API | OpenAPI / Swagger |
| Correo | Resend y Gmail OAuth |
| Calendario | Google Calendar API |
| Archivos | Google Drive / Apps Script |
| IA | Gemini |
| Pruebas | Vitest, Testing Library, JUnit |

## Estructura

```text
AquaSeleccion/
├── backend/
│   ├── api/                 endpoints PHP por módulo
│   ├── config/              conexión, sesión y configuración local
│   ├── docs/guias/          guías Word por rol
│   ├── helpers/             autorización, correo, Drive, IA, Meet
│   ├── sql/                 migraciones y scripts de datos
│   ├── templates/emails/    plantillas HTML de correo
│   └── uploads/             archivos privados de postulaciones
├── docs/
│   ├── guias/               generador y capturas de guías
│   └── EFT_IMPLEMENTACION.md
├── spring-backend/          API Spring Boot
├── src/
│   ├── components/          componentes UI y layout
│   ├── pages/               vistas por módulo
│   ├── routes/              router y permisos
│   └── services/            cliente HTTP y APIs
├── package.json
├── vite.config.js
└── README.md
```

## Ejecución local

### Requisitos

- XAMPP con Apache y MySQL/MariaDB activos.
- Node.js y npm.
- Java 21 o superior.
- Proyecto en `C:\xampp\htdocs\AquaSeleccion`.

### Base de datos

Crear la base `aquaseleccion` y aplicar las migraciones de `backend/sql/` en orden. Las migraciones relevantes incluyen:

```text
2026-11-28_compatibilidad_esquema_legacy.sql
2026-11-01_analista.sql
migracion_evaluacion.sql
migracion_evaluacion_bateria.sql
migracion_historial.sql
migracion_historial_cargo.sql
migracion_jefatura.sql
migracion_seguridad.sql
2026-11-28_flujo_entrevista.sql
2026-11-29_resumen_jefatura.sql
2026-12-15_google_oauth_state.sql
2026-12-15_trabajadores.sql
2026-12-15_ofertas.sql
2026-12-15_meet_reservas.sql
```

Aplicar con:

```bash
mysql -u root aquaseleccion < backend/sql/<archivo>.sql
```

### Configuración

Copiar las plantillas locales necesarias:

```text
backend/config/conexion.example.php       -> conexion.php
backend/config/resend.example.php         -> resend.php
backend/config/google_oauth.example.php   -> google_oauth.local.php
backend/config/drive.example.php          -> drive.php
backend/config/calendario.example.php     -> calendario.php
```

No subir configuraciones locales con credenciales reales.

### Levantar servicios

Apache/MySQL desde XAMPP:

```text
http://localhost/AquaSeleccion
```

API Spring:

```powershell
cd spring-backend
.\mvnw.cmd spring-boot:run
```

O ejecutar el JAR compilado:

```powershell
java -jar spring-backend/target/aquaseleccion-api-1.0.0.jar
```

Frontend:

```powershell
npm install
npm run dev -- --host 127.0.0.1
```

URLs locales:

```text
Frontend:         http://127.0.0.1:5173
Login:            http://127.0.0.1:5173/login
Portal público:   http://127.0.0.1:5173/ofertas
Swagger:          http://127.0.0.1:8081/swagger-ui.html
Backend PHP:      http://localhost/AquaSeleccion/backend
```

Vite redirige `/api` a Spring (8081) y `/backend` a Apache.

## Guías de uso

Cada módulo tiene una sección **Guía de uso** en su menú lateral:

```text
Administrador  -> /admin/guia
Analista       -> /analista/guia
Evaluador      -> /evaluador/guia
Jefatura       -> /jefatura/guia
```

Los documentos Word están en `backend/docs/guias/`:

```text
Guia_uso_Administrador.docx
Guia_uso_Analista.docx
Guia_uso_Evaluador.docx
Guia_uso_Jefatura.docx
Guia_uso_Portal_publico.docx
```

La descarga usa:

```text
/backend/api/guias/descargar.php?guia=<rol>
```

El endpoint valida el rol, excepto la guía pública del portal. El acceso directo a los `.docx` está bloqueado.

Las capturas fuente y el generador están en:

```text
docs/guias/capturas/
docs/guias/generar_guias.py
```

## Pruebas y calidad

```powershell
npm run lint
npm test -- --run --maxWorkers=2
npm run build
```

Backend Spring:

```powershell
cd spring-backend
.\mvnw.cmd test
```

Estado actual:

```text
Frontend: 31 archivos, 104 pruebas aprobadas
Spring: 5 pruebas de integración aprobadas
```

La cobertura formal de 85% por capa aún no está configurada ni acreditada.

## Seguridad y buenas prácticas

- Los archivos de `backend/uploads` están protegidos contra acceso directo.
- Los CV, transcripciones e informes se consultan solo mediante endpoints autenticados.
- Las API keys y credenciales deben permanecer en archivos locales ignorados por Git o variables de entorno.
- Los roles se validan en el backend y en las rutas del frontend.
- El inicio de sesión combina JWT para Spring y sesión PHP para módulos heredados.
- La IA es un apoyo de transcripción y análisis; Jefatura mantiene la decisión final.
- No usar datos personales reales en demostraciones.

## Estado EFT y pendientes

Implementado:

- Ofertas públicas y administración.
- Portal público con paginación.
- Postulación externa e interna.
- Carpeta privada por postulación.
- Drive para CV.
- Confirmaciones y notificaciones con Resend.
- Google Calendar/Meet con invitación y reprogramación.
- Gemini para transcripción y análisis.
- JWT, Swagger y API Spring.
- Guías Word con capturas.
- Tabla paginada de solicitudes.

Pendiente o en mejora:

- Cobertura automatizada de 85% por capa.
- Simulación/documentación de Microsoft Entra ID.
- Tutorial guiado dentro de la aplicación.
- Manual, informe técnico y registro de correcciones.
- Despliegue reproducible en un entorno público.
- Empaquetado de evidencias individuales.

## Git

Rama de trabajo principal:

```text
main
```

Antes de publicar cambios:

```powershell
npm run lint
npm run build
git status
```

Usar commits con formato Conventional Commits y no subir credenciales, `node_modules`, `dist` ni archivos subidos por usuarios.
