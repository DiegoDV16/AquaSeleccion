# AquaSeleccion

Sistema de Gestión de Evaluaciones Psicolaborales y Reclutamiento para **Empresas AquaChile S.A.**

El proyecto es un monolito con frontend SPA en React y backend PHP sobre MySQL. Cubre el flujo de postulación externa e interna, la gestión de usuarios, la asignación de evaluaciones psicolaborales y la trazabilidad de las solicitudes.

- **Versión actual:** `0.1.0` (MVP)
- **Repositorio:** https://github.com/DiegoDV16/AquaSeleccion
- **Rama principal:** `main`
- **Estrategia de ramas:** ver [`docs/ESTRATEGIA-RAMAS.md`](docs/ESTRATEGIA-RAMAS.md)
- **Documento de requisitos:** ver [`docs/ERS.md`](docs/ERS.md)
- **Backend Spring Boot (rama `feature/spring-boot-rubrica`):** ver [`spring-backend/README.md`](spring-backend/README.md)

---

## Migracion a Spring Boot (rama experimental)

La rama `feature/spring-boot-rubrica` agrega un backend REST en Spring Boot con:

- Spring Security y JWT con roles.
- CRUD REST de usuarios, candidatos, trabajadores y solicitudes.
- OpenAPI/Swagger.
- Pruebas de integracion con H2.
- Proxy `/api` en Vite.
- Login del frontend con JWT y sesion PHP heredada.

La migracion es incremental: los modulos de IA, correo, Calendar, Drive, OAuth y parte del flujo de evaluaciones continuan en PHP mientras se completa el reemplazo. Ver [`spring-backend/README.md`](spring-backend/README.md).

### Guías de uso

Las guías Word por rol se encuentran en `backend/docs/guias/` y se descargan desde el botón **Guía de uso** del Dashboard o pantalla inicial de cada módulo. Cada módulo incluye además una sección **Guía de uso** en su menú lateral. El portal público ofrece la guía de postulación. Incluyen capturas reales de las pantallas principales. La descarga usa `backend/api/guias/descargar.php?guia=...`, valida el rol y bloquea el acceso directo a los archivos.

- `Guia_uso_Administrador.docx`
- `Guia_uso_Analista.docx`
- `Guia_uso_Evaluador.docx`
- `Guia_uso_Jefatura.docx`
- `Guia_uso_Portal_publico.docx`

### Avance EFT

La rama incorpora ofertas laborales y portal publico, carpeta privada por postulacion, reserva Google Calendar con Meet, confirmacion Resend al postulante, tablero Kanban y proteccion de uploads. Revisar [`docs/EFT_IMPLEMENTACION.md`](docs/EFT_IMPLEMENTACION.md) y las migraciones `2026-12-15_ofertas.sql` y `2026-12-15_meet_reservas.sql`.

---

## 1. Funcionalidades

### Portal público
- Formulario de postulación externa en `/postular`.
- Datos personales, selección dependiente **Familia de cargo → Cargo**, carga de currículum y consentimiento de tratamiento de datos.
- Confirmación con número de seguimiento del candidato.

### Módulo Administrador
- Dashboard con métricas de postulaciones y evaluaciones.
- Listado de candidatos con previsualización y descarga del CV.
- Registro de postulaciones internas mediante un modal, con CV opcional.
- CRUD de usuarios del sistema (crear, editar, eliminar, activar/inactivar).
- Historial y trazabilidad de solicitudes.

### Módulo Jefatura
- Bandeja de evaluaciones remitidas directamente por el Evaluador para aceptar o rechazar definitivamente.
- Resumen ejecutivo generado con IA para ordenar evidencia, brechas y puntos a verificar; no recomienda la decisión.
- Correo automático al postulante con el resultado final de aceptación o rechazo.
- Panel de resoluciones con indicadores globales y evaluaciones finalizadas por evaluador.
- Consulta de usuarios del sistema en modo solo lectura.
- Historial y auditoría con filtros y exportación CSV, sin permisos de modificación.

### Módulo Analista de Reclutamiento
- Creación y edición de solicitudes antes del envío de la evaluación, con asignación o cambio del Evaluador responsable y eliminación de duplicados.
- Acceso a transcripciones y análisis opcional de CV/entrevista con IA, sin bloquear la decisión de Jefatura.
- Listado, filtros y detalle de solicitudes, candidatos y CV.

### Módulo Profesional Evaluador
- Bandeja de solicitudes asignadas y evaluación de postulantes.
- Formulario de evaluación psicolaboral: fecha, resultado, estado y observaciones.
- Enlace de Google Meet enviado al postulante desde la cuenta Gmail profesional vinculada mediante OAuth.
- Carga de audio/video consentido, transcripción con Gemini y selección manual de la voz del postulante.
- La transcripción final se guarda junto con la evaluación al enviarla directamente a Jefatura, sin una etapa de aprobación del Analista.

### Autenticación
- Login institucional por correo y contrasena.
- Sesión PHP en el servidor; el rol determina automáticamente el módulo de destino.
- Rutas protegidas por rol en el frontend y validación de permisos en los endpoints PHP.

---

## 2. Stack y versiones

### Entorno verificado

| Componente | Versión |
| --- | --- |
| Node.js | `24.20.0` |
| npm | `12.2.1` |
| PHP | `8.2.12` |
| Servidor web | Apache (XAMPP) |
| Base de datos | MySQL/MariaDB de XAMPP, puerto `3306`, base `aquaseleccion` |

### Dependencias del frontend

| Dependencia | Declarada en `package.json` | Instalada |
| --- | --- | --- |
| React | `^18.3.1` | `18.3.1` |
| React DOM | `^18.3.1` | `18.3.1` |
| React Router DOM | `^6.28.0` | `6.30.6` |
| Bootstrap | `^5.3.3` | `5.3.8` |
| Bootstrap Icons | `^1.11.3` | `1.13.1` |
| `docx` | `^9.16.2` | `9.16.2` |
| `mammoth` | `^1.13.0` | `1.13.0` |
| Vite | `^8.3.5` | `8.3.5` |
| `@vitejs/plugin-react` | `^6.1.2` | `6.1.2` |
| ESLint | `^9.15.0` | `9.39.5` |
| `@eslint/js` | `^9.15.0` | `9.39.5` |
| `eslint-plugin-react-hooks` | `^5.0.0` | `5.2.0` |
| `eslint-plugin-react-refresh` | `^0.4.14` | `0.4.26` |
| `globals` | `^15.12.0` | `15.15.0` |
| Vitest | `^5.0.5` | `5.0.5` |

### Backend
- PHP 8.2 con PDO y `declare(strict_types=1)`.
- MySQL/MariaDB.
- Autenticación con `password_hash` / `password_verify` y sesiones nativas de PHP.
- Sin framework PHP ni ORM.

---

## 3. Estructura del proyecto

```text
AquaSeleccion/
├── backend/
│   ├── api/
│   │   ├── auth/           login.php, logout.php, session.php
│   │   ├── candidatos/     listar.php, crear.php, actualizar.php, cv.php, descargar_cv.php
│   │   ├── evaluaciones/   listar.php, detalle.php, guardar.php, transcribir_entrevista.php, analizar_entrevista.php
│   │   ├── historial/      listar.php
│   │   ├── solicitudes/    listar.php, crear.php, detalle.php, evaluadores.php
│   │   └── usuarios/       listar.php, c_usuario.php, u_usuario.php, d_usuario.php
│   ├── config/             conexión, sesión, roles, catálogos y controlador de candidato
│   ├── helpers/            respuesta JSON, permisos, mapeos, validaciones y cliente Gemini
│   ├── sql/                ajustes de esquema del MVP
│   └── uploads/cv/         currículums almacenados
├── docs/                   documentación y estrategia de ramas
├── src/
│   ├── components/         layout y componentes UI reutilizables
│   ├── context/            autenticación y sesión
│   ├── mock/               datos simulados de módulos aún no persistidos
│   ├── pages/              vistas por módulo
│   ├── routes/             router y guardas de acceso
│   └── services/           cliente HTTP y APIs
├── index.html
├── package.json
└── vite.config.js
```

---

## 4. Instalación y ejecución

### Requisitos
- XAMPP con Apache y MySQL/MariaDB iniciados.
- Node.js y npm.
- El proyecto debe ubicarse en `C:\xampp\htdocs\AquaSeleccion`, porque el frontend y el proxy usan esa ruta.

### Pasos

```bash
npm install
```

1. Crear la base de datos `aquaseleccion` en MySQL.
2. Crear las tablas utilizadas por el backend: `rol`, `usuario`, `familiacargo`, `cargo`, `candidato`, `solicitudevaluacion` y `evaluacion`.
3. Si la base fue creada con el esquema legado que usa `idEstado` en `solicitudevaluacion` y `evaluacion`, aplicar primero la compatibilidad:

```bash
mysql -u root aquaseleccion < backend/sql/2026-11-28_compatibilidad_esquema_legacy.sql
```

4. Aplicar el ajuste de esquema del módulo Analista (prioridad y fecha de asignación):

```bash
mysql -u root aquaseleccion < backend/sql/2026-11-01_analista.sql
```

5. Aplicar las migraciones del módulo Evaluador:

```bash
mysql -u root aquaseleccion < backend/sql/migracion_evaluacion.sql
mysql -u root aquaseleccion < backend/sql/migracion_evaluacion_bateria.sql
```

6. Crear y poblar la tabla de historial:

```bash
mysql -u root aquaseleccion < backend/sql/migracion_historial.sql
mysql -u root aquaseleccion < backend/sql/migracion_historial_cargo.sql
```

7. Crear el rol Jefatura:

```bash
mysql -u root aquaseleccion < backend/sql/migracion_jefatura.sql
```

8. Crear las tablas y protecciones de seguridad:

```bash
mysql -u root aquaseleccion < backend/sql/migracion_seguridad.sql
```

9. Crear las tablas del flujo de entrevista, revisión del Analista, decisiones de Jefatura y cuentas Google:

```bash
mysql -u root aquaseleccion < backend/sql/2026-11-28_flujo_entrevista.sql
```

9b. Crear la tabla de estado OAuth de Google:

```bash
mysql -u root aquaseleccion < backend/sql/2026-12-15_google_oauth_state.sql
```

9c. Crear la base de trabajadores internos y cargar los registros ficticios:

```bash
mysql -u root aquaseleccion < backend/sql/2026-12-15_trabajadores.sql
```

9d. Crear las ofertas laborales y los campos de expediente de postulación:

```bash
mysql -u root aquaseleccion < backend/sql/2026-12-15_ofertas.sql
```

9e. Crear los campos de reserva Google Calendar/Meet:

```bash
mysql -u root aquaseleccion < backend/sql/2026-12-15_meet_reservas.sql
```

10. Copiar la plantilla de conexión:

```bash
cp backend/config/conexion.example.php backend/config/conexion.php
```

11. Ajustar las credenciales en `backend/config/conexion.php` si es necesario.
12. Verificar que Apache sirva el proyecto en `http://localhost/AquaSeleccion`.
13. Iniciar el frontend:

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Postulación pública: `http://localhost:5173/postular`
- Login: `http://localhost:5173/login`
- Backend: `http://localhost/AquaSeleccion/backend`

### Configuración opcional de IA para entrevistas

- Define `GEMINI_API_KEY` como variable de entorno disponible para Apache; opcionalmente define `GEMINI_MODEL` (por defecto `gemini-3.5-flash-lite`) y reinicia Apache. La clave nunca se configura en React ni se versiona.
- Para admitir grabaciones de hasta 250 MB, configura el `php.ini` usado por Apache con `upload_max_filesize=250M`, `post_max_size=260M`, `max_input_time` y `max_execution_time` adecuados; luego reinicia Apache. La carga falla con un mensaje explícito si los límites PHP son inferiores.
- El Evaluador confirma el consentimiento, carga audio/video y selecciona manualmente cuál hablante es el postulante. La transcripción queda guardada para el Analista. Gemini Files API procesa archivos grandes y el archivo temporal del proveedor se elimina al completar la transcripción.
- El Analista puede analizar CV, cargo, criterios y transcripción con IA después del envío. Este análisis es complementario y no bloquea la decisión de Jefatura. La puntuación es orientativa; la decisión final corresponde a Jefatura.
- PDF y DOCX se procesan desde el CV asignado; los archivos `.doc` requieren pegar su texto manualmente. El informe DOCX se descarga localmente.
- No se crea una reunión automáticamente: el Evaluador pega el enlace de Google Meet que generó y lo envía por Gmail OAuth. El correo incluye la fecha y hora del envío en hora de Chile, un recordatorio de puntualidad y el enlace. Esa marca horaria no programa la entrevista. Se solicita solo `gmail.send`, `openid` y `email`; el mensaje se envía desde la cuenta Google conectada al Evaluador, que puede ser distinta de su correo registrado en AquaSeleccion.
- Para conectar Gmail, habilita Gmail API en Google Cloud, configura la pantalla OAuth y crea un cliente OAuth de tipo aplicación web. Registra como URI de redirección `http://localhost/AquaSeleccion/backend/api/integraciones/google/callback.php`. Copia `backend/config/google_oauth.example.php` como `backend/config/google_oauth.local.php`, completa el Client ID, Client Secret, URI y `frontendUrl` (por ejemplo `http://127.0.0.1:5173`), y genera una clave de cifrado Base64 de 32 bytes con `php -r "echo base64_encode(random_bytes(32));"`. `backend/config/google_oauth.local.php` está excluido explícitamente en `.gitignore`; nunca lo subas al repositorio.
- Google puede exigir usuarios de prueba, verificación OAuth o aprobación administrativa de Workspace. No compartas secretos OAuth en el chat. Antes de usar datos reales o desplegar, revisa las condiciones de tratamiento, retención y residencia de datos con la organización.

### Configuración de Resend

El correo se envía desde PHP con Resend para:

- Avisar al Analista cuando llega una nueva postulación.
- Avisar al Evaluador cuando el Analista le asigna una solicitud.
- Comunicar al postulante la decisión final de Jefatura.

1. Copiar la plantilla:

```bash
cp backend/config/resend.example.php backend/config/resend.php
```

2. Configurar `api_key`, `from`, `analyst_fallback` y, para pruebas, `test_recipient`:

```php
return [
    'api_key' => 're_TU_API_KEY',
    'from' => 'AquaSeleccion <onboarding@resend.dev>',
    'analyst_fallback' => 'analista@aquachile.cl',
    'test_recipient' => 'prueba.drive.ac@gmail.com',
    'app_url' => 'http://localhost:5173',
];
```

3. En producción, dejar `test_recipient` vacío para enviar a los correos reales.

Las plantillas están en `backend/templates/emails/`. Si un correo falla, la postulación, asignación o decisión igual queda registrada.

### Cómo revisar el flujo en local

1. Inicia Apache y MySQL, confirma `backend/config/conexion.php` y aplica las migraciones en el orden indicado arriba. Haz un respaldo antes de cambiar una base con datos.
2. Inicia el frontend con `npm run dev` e inicia sesión con usuarios activos de la base de datos que tengan los roles Evaluador, Analista y Jefatura. No se incluyen contraseñas de prueba en el repositorio.
3. En `/analista/solicitudes`, pulsa **Nueva solicitud**, selecciona candidato y Evaluador, y envía la asignación. Para modificar o eliminar una solicitud existente, usa las acciones de la lista mientras el Evaluador aún no haya enviado su evaluación.
4. En `/evaluador/mis-solicitudes`, abre la solicitud asignada, conecta Gmail si enviarás una invitación, pega el enlace de Meet y carga la grabación con consentimiento. Al terminar la evaluación, envíala directamente a Jefatura.
5. El Analista puede revisar la transcripción y generar un análisis IA complementario, pero la solicitud ya está disponible para Jefatura y no espera aprobación del Analista. El informe DOCX se descarga desde el detalle del Analista.
6. En `/jefatura/resoluciones`, revisa la evaluación, la transcripción y la grabación; luego acepta o rechaza al candidato. Los estados se ven en las bandejas y el historial.

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo Vite en el puerto 5173 |
| `npm run build` | Compilación de producción |
| `npm run preview` | Previsualización de la compilación |
| `npm run lint` | Análisis estático con ESLint |
| `npm test -- --run` | Ejecuta la suite completa de Vitest |

> La suite actual contiene **31 archivos y 103 pruebas**, todas aprobadas. Cubre layout, autenticación, permisos por rol, filtros, historial, formularios de postulación, creación de solicitudes, evaluación y lectura de usuarios, además del asistente de entrevista, el resumen de Jefatura y el DOCX. No se mide cobertura formal ni se cubren todos los formularios CRUD.

---

## 5. Reglas de negocio actuales

### 5.1 Roles y permisos

| ID | Rol | Acceso |
| --- | --- | --- |
| 1 | Administrador | `/admin/dashboard`, candidatos, usuarios e historial |
| 2 | Analista de Reclutamiento | Candidatos, transcripciones, revisión y análisis de solicitudes |
| 3 | Profesional Evaluador | Gestionar las solicitudes asignadas y remitirlas a Jefatura |
| 4 | Colaborador | Sin acceso a módulos de gestión; puede ser postulante interno |
| 5 | Jefatura | Resolver solicitudes enviadas directamente por el Evaluador |

Reglas:
- El rol se obtiene desde la base de datos al iniciar sesión; el usuario no puede elegir módulo.
- Un usuario con rol sin módulo asignado (por ejemplo, Colaborador) no puede iniciar sesión en la plataforma.
- Solo el Analista crea solicitudes y asigna cada una a un Evaluador activo.
- Mientras una solicitud siga en estado `pendiente` o `en_proceso` y el Evaluador no haya enviado su evaluación, el Analista puede editar prioridad, observaciones y Evaluador asignado, o eliminar físicamente una solicitud duplicada. Tras el envío, la solicitud queda bloqueada para proteger la evaluación realizada.
- El Evaluador realiza la entrevista y la evaluación, y la envía directamente a Jefatura. El Analista puede generar un análisis complementario, pero no aprueba ni bloquea este flujo.
- Jefatura decide aceptar o rechazar definitivamente al candidato.
- Las rutas del frontend están protegidas por rol y los endpoints de lectura validan la sesión; las mutaciones de usuarios siguen reservadas al Administrador.
- Cada usuario tiene un rol único y un estado `activo` o `inactivo`.

### 5.2 Autenticación y sesión

- El correo debe existir en la tabla `usuario`.
- El usuario debe estar activo (`estado = 1`); si está inactivo, se rechaza el acceso.
- La contrasena se valida con `password_verify` contra el hash almacenado.
- Al iniciar sesión se regenera el ID de sesión.
- La sesión PHP es la única fuente de verdad; al recargar la página se restaura consultando `session.php`.
- La cookie de sesión es `HttpOnly` y `SameSite=Lax`.
- El cierre de sesión destruye la sesión en el servidor y elimina la cookie.
- No existe actualmente recuperación de contrasena; el enlace es solo visual.

### 5.3 Postulación externa

- Disponible públicamente en `/postular`, sin autenticación.
- Campos obligatorios: nombres, apellido paterno, apellido materno, correo, teléfono, familia de cargo, cargo, currículum y autorización de tratamiento de datos.
- Largos máximos validados en backend:
  - Nombres: 50 caracteres.
  - Apellido paterno: 25 caracteres.
  - Apellido materno: 25 caracteres.
  - Correo: 50 caracteres.
  - Teléfono: 15 caracteres.
  - Observaciones: 500 caracteres.
- El correo debe tener formato válido.
- El cargo seleccionado debe pertenecer a la familia seleccionada.
- El currículum es obligatorio y debe ser `.pdf`, `.doc` o `.docx`.
- El archivo se valida por extensión y tipo MIME real.
- Tamaño máximo de archivo: 5 MB; nombre de archivo máximo: 255 caracteres.
- El archivo se guarda con un nombre aleatorio en `backend/uploads/cv`.
- Además de la copia local, el currículum se envía a Google Drive mediante un Web App de Apps Script (`docs/drive/Code.gs`), dentro de una carpeta por postulante (`APELLIDO_PATERNO APELLIDO_MATERNO NOMBRES - ID`). La configuración está en `backend/config/drive.php` (copiar desde `drive.example.php`).
- Si la subida a Drive falla, no se registra la postulación y se elimina la copia local.
- Si falla el registro en base de datos, el archivo subido se elimina.
- La postulación se registra como candidato externo (`idUsuario = NULL`) con fecha de solicitud y número de seguimiento.
- La autorización de tratamiento de datos es obligatoria, conforme a la Ley N° 19.628.
- Al finalizar se muestra un mensaje con el número de seguimiento y se redirige al formulario.

### 5.4 Postulación interna

- Puede registrarla un usuario autenticado con rol **Administrador**.
- Se accede desde **Administrador → Candidatos → Nueva postulación interna**, que abre un modal.
- El formulario consume `backend/api/candidatos/crear.php` en formato multipart; la fecha de registro se toma del sistema y es de solo lectura.
- La postulación queda asociada al usuario que la registra y se identifica como interna.
- El currículum es opcional: admite PDF, DOC o DOCX de hasta 5 MB.
- El formulario permite observaciones de hasta 500 caracteres.
- Ya no existe una página de postulación directa en `/admin/postular-interno`; el alta se realiza desde el modal de Candidatos.

### 5.5 Gestión de usuarios

- Solo el Administrador puede listar, crear, editar y eliminar usuarios.
- Para crear un usuario son obligatorios: rol, nombres, apellido paterno, correo y contrasena.
- El correo debe ser válido y único en el sistema.
- La contrasena se almacena siempre como hash.
- En la edición, si el campo contrasena queda vacío, la contrasena actual no cambia.
- El estado se normaliza a `1` (activo) o `0` (inactivo).
- Un administrador no puede eliminar su propio usuario.
- La interfaz permite asignar los roles Administrador, Analista, Evaluador y Jefatura; el rol Colaborador se reserva para empleados sin acceso.
- Las operaciones requieren sesión activa de Administrador; sin sesión responden `401` y con otro rol `403`.

### 5.6 Candidatos

- Un candidato puede originarse por postulación externa o interna.
- El origen se distingue por el tipo de postulación (`externa` / `interna`).
- El Analista registra postulaciones internas manualmente y puede adjuntar el CV (opcional); el Administrador mantiene la postulación interna desde su módulo.
- La postulación interna registrada por el Analista queda vinculada al usuario de la sesión (`candidato.idUsuario`), por lo que el origen se muestra como interna.
- Los candidatos externos pueden tener currículum adjunto; las postulaciones internas pueden respaldarse con el CV cargado o con el legajo del colaborador.
- El estado del candidato se deriva de su última solicitud y evaluación: `pendiente`, `en_proceso`, `apto`, `no_apto` o `con_observaciones`.
- El CV se previsualiza desde el archivo almacenado en el servidor: PDF en un visor integrado y DOCX convertido a HTML. Los `.doc` antiguos no se previsualizan, pero se pueden descargar. La descarga se hace mediante un endpoint autenticado y conserva el nombre `CV_<id>`.

### 5.7 Solicitudes de evaluación

- Una solicitud vincula un candidato con un evaluador responsable y un cargo.
- Estados posibles:
  - `pendiente`: creada y asignada, aún no iniciada.
  - `en_proceso`: evaluación en curso.
  - `pendiente_analista`: estado legado para solicitudes en revisión del flujo anterior.
  - `devuelta_evaluador`: estado legado en que el Analista solicitó cambios o antecedentes.
  - `aprobada_evaluador`: estado legado aprobado por el Analista y pendiente de envío a Jefatura.
  - `rechazada_analista`: el Analista determina que no continúa.
  - `pendiente_jefatura`: el Evaluador remitió directamente la solicitud y falta la decisión final.
  - `seleccionado` / `rechazado`: decisión final de Jefatura.
  - `finalizada`: estado legado de evaluaciones cerradas.
- Resultados posibles, solo al finalizar:
  - `apto`
  - `no_apto`
  - `con_observaciones`
- Prioridades: `baja`, `normal`, `alta`.
- La solicitud se persiste en MySQL: `solicitudevaluacion.idUsuario` identifica al evaluador asignado, `fechaSolicitud` la creación y `fechaAsignacion` se registra automáticamente con la fecha del sistema.
- En una postulación interna, `candidato.idUsuario` es el colaborador postulado; `solicitudevaluacion.idUsuario` es el evaluador asignado, que siempre debe tener rol Evaluador y estado activo.
- La solicitud se crea desde el módulo Analista, quien asigna un Evaluador activo. Mientras no se haya enviado la evaluación, puede modificar esa asignación, prioridad y observaciones. La lista de candidatos disponibles excluye postulantes con una solicitud activa.
- El Analista puede eliminar solicitudes duplicadas solo antes del envío de la evaluación. Se eliminan también el borrador y la entrevista asociados; el historial conserva los movimientos desvinculados de la solicitud.
- Un candidato no puede tener más de una solicitud activa en estados `pendiente`, `en_proceso`, `devuelta_evaluador`, `pendiente_analista`, `aprobada_evaluador` o `pendiente_jefatura`.
- Cada solicitud debe tener un candidato y un evaluador responsable; la fecha de asignación se registra automáticamente con la fecha del sistema.
- El evaluador solo ve las solicitudes cuyo `evaluador_id` coincide con su usuario.
- El Evaluador guarda un borrador en estado `en_proceso`; al completar y enviar la evaluación con transcripción, la solicitud pasa directamente a `pendiente_jefatura`.
- El Analista puede contrastar CV, cargo y transcripción con IA de forma opcional. El análisis y su puntaje son orientativos, y no forman parte de una aprobación intermedia.
- Jefatura registra la decisión final como `seleccionado` o `rechazado`.
- El módulo Evaluador usa endpoints propios en `backend/api/evaluaciones/`; el listado y el detalle filtran siempre por el evaluador de la sesión.
- La evaluación admite antecedentes de entrevista opcionales: cargo actual o de referencia y comentario del evaluador. No son una batería de tests psicométricos.
- La carga de audio/video exige consentimiento y selección manual de la voz del postulante. Gemini transcribe; la grabación se almacena fuera del acceso web y la transcripción queda disponible para el Analista.
- El análisis con IA usa el cargo, el CV, la transcripción y los criterios laborales. El puntaje de 1 a 100 es orientativo y nunca decide automáticamente una contratación o descarte.
- La integración de Gmail envía el enlace de Meet que proporciona el Evaluador; no crea la reunión. El acceso OAuth se concede individualmente a la cuenta profesional del Evaluador.
- Las observaciones se limitan a 250 caracteres; `estadoSolicitudEvaluacion` e `historialsolicitudes.estado` soportan los nuevos estados del flujo.
- Tras enviar directamente a Jefatura, el Evaluador queda en modo solo lectura mientras se espera la decisión final.

### 5.8 Trazabilidad

- Cada movimiento del historial registra: solicitud, candidato, tipo de gestión, acción, detalle, usuario que ejecutó la acción, estado y fecha.
- Tipos de gestión: `externa` e `interna`.
- Los movimientos guardan el `idCargo` y el nombre del cargo como respaldo histórico, además del candidato y usuario.
- El historial permite filtrar por tipo, estado, texto (ID de solicitud o candidato) y mes.
- Los movimientos se registran al crear solicitudes, guardar el borrador, enviar a Jefatura, realizar revisiones opcionales y decidir.
- El botón **Exportar CSV** descarga los movimientos que coinciden con los filtros actuales, con codificación UTF-8 para Excel.

### 5.9 Catálogos de cargos

- Los cargos se agrupan por familia de cargo.
- El formulario de postulación carga familias y cargos desde `c_listaCargosDisponibles.php`.
- La selección de cargo depende de la familia elegida; al cambiar de familia se limpia el cargo.
- En los datos simulados solo se muestran cargos con estado `activo`; el endpoint actual devuelve las familias con sus cargos asociados.

### 5.10 Seguridad y datos

- Todas las consultas usan sentencias preparadas con PDO.
- Los errores de base de datos se registran en el log y no se exponen al usuario.
- Los endpoints responden JSON con la estructura `{ ok, mensaje, ... }`.
- Los archivos subidos se validan por extensión y MIME, se renombran aleatoriamente y se eliminan si el registro falla.
- El archivo `backend/config/conexion.php` está excluido de Git; se usa `conexion.example.php` como plantilla.
- No se deben subir credenciales, `node_modules`, `dist` ni archivos `.env`.

---

## 6. Estado actual del MVP

### Implementado con backend real
- Login, logout y restauración de sesión.
- CRUD de usuarios con control de permisos.
- Registro de postulaciones externas e internas en la tabla `candidato`.
- Carga de currículum con validación y almacenamiento.
- Catálogo de familias y cargos desde base de datos.
- Módulo Analista: registro de postulaciones internas con CV opcional, listado, edición y detalle de candidatos con previsualización y descarga del CV en PDF, DOC y DOCX.
- Módulo Administrador: listado de candidatos y registro de postulaciones internas con CV opcional mediante modal.
- Módulo Analista: creación de solicitudes y asignación a profesionales Evaluadores activos.
- Módulo Evaluador: bandeja asignada, invitación Gmail/Meet, audio/video, transcripción Gemini y envío directo a Jefatura.
- Módulo Analista: análisis asistido opcional de las entrevistas sin etapa de aprobación intermedia.
- Módulo Jefatura: bandeja de evaluación, transcripción, grabación y decisión final.
- Módulo Administrador: dashboard con métricas, solicitudes recientes, actividad y distribuciones calculadas desde MySQL.
- Módulo Jefatura: resoluciones finales e historial en modo solo lectura.
- Historial y trazabilidad de solicitudes en `historialsolicitudes`, con filtros por tipo, estado, texto y mes.
- Exportación CSV del historial filtrado.

### Pendiente o limitado
- Recuperación de contrasena.
- Cobertura de pruebas limitada a layout, autenticación, permisos, filtros, historial y formularios principales; no se mide cobertura formal.
- Configuración de entorno para producción (las URLs del backend están fijadas a `localhost/AquaSeleccion`).

---

## 7. Flujo de trabajo Git

El proyecto sigue una estrategia de ramas con `main`, `develop` y ramas `feature/*` integradas mediante Pull Request. Los detalles completos están en [`docs/ESTRATEGIA-RAMAS.md`](docs/ESTRATEGIA-RAMAS.md).

Antes de cada entrega:

```bash
npm run lint
npm run build
```

Los mensajes de commit siguen el formato Conventional Commits: `tipo(ámbito): descripción en imperativo`.

---

© AquaChile S.A. — AquaSeleccion v0.1.0 (MVP)
