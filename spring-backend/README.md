# AquaSeleccion API — Spring Boot

Backend REST de AquaSeleccion construido con Spring Boot 3.5, Spring Security, JWT, Spring Data JPA, MySQL y OpenAPI/Swagger.

## Requisitos

- Java 21 o superior.
- MySQL/MariaDB con la base `aquaseleccion`.
- No es necesario instalar Maven: el proyecto incluye Maven Wrapper.

## Ejecutar

Desde esta carpeta:

```powershell
.\mvnw.cmd spring-boot:run
```

O compilar y ejecutar el JAR:

```powershell
.\mvnw.cmd -DskipTests package
java -jar target\aquaseleccion-api-1.0.0.jar
```

La API queda en:

```text
http://127.0.0.1:8081
```

Swagger UI:

```text
http://127.0.0.1:8081/swagger-ui.html
http://127.0.0.1:8081/v3/api-docs
```

## Configuracion

La configuracion principal esta en `src/main/resources/application.yml`.

Variables disponibles:

```text
DB_URL
DB_USERNAME
DB_PASSWORD
SERVER_PORT
JWT_SECRET
JWT_EXPIRATION_MS
JWT_REFRESH_EXPIRATION_MS
CORS_ALLOWED_ORIGINS
```

El valor por defecto de `JWT_SECRET` es solo para desarrollo. En un ambiente real debe reemplazarse por un secreto de al menos 32 bytes.

La API usa las tablas existentes de `aquaseleccion`; no ejecuta migraciones ni elimina datos (`ddl-auto: none`).

## Autenticacion JWT

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "correo": "analista@aquachile.cl",
  "contrasena": "Analista2026!"
}
```

Respuesta:

```json
{
  "ok": true,
  "accessToken": "...",
  "refreshToken": "...",
  "tokenType": "Bearer",
  "expiresIn": 28800,
  "usuario": {},
  "rol": {}
}
```

Las peticiones protegidas usan:

```http
Authorization: Bearer <accessToken>
```

### Endpoints de autenticacion

| Metodo | Ruta | Descripcion |
| --- | --- | --- |
| POST | `/api/auth/login` | Inicia sesion y entrega tokens |
| GET | `/api/auth/session` | Devuelve el usuario del token |
| POST | `/api/auth/refresh` | Renueva el access token |
| POST | `/api/auth/logout` | Cierra la sesion del cliente |

## Endpoints REST

| Metodo | Ruta | Roles |
| --- | --- | --- |
| GET | `/api/usuarios` | Administrador, Jefatura |
| GET | `/api/usuarios/{id}` | Administrador, Jefatura |
| POST | `/api/usuarios` | Administrador |
| PUT | `/api/usuarios/{id}` | Administrador |
| DELETE | `/api/usuarios/{id}` | Administrador |
| GET | `/api/candidatos` | Administrador, Analista, Jefatura |
| GET | `/api/candidatos/{id}` | Administrador, Analista, Jefatura |
| POST | `/api/candidatos` | Administrador, Analista |
| PUT | `/api/candidatos/{id}` | Administrador, Analista |
| DELETE | `/api/candidatos/{id}` | Administrador, Analista |
| GET | `/api/trabajadores?q=` | Administrador, Analista |
| GET | `/api/trabajadores/{id}` | Administrador, Analista |
| POST | `/api/trabajadores` | Administrador |
| PUT | `/api/trabajadores/{id}` | Administrador |
| DELETE | `/api/trabajadores/{id}` | Administrador |
| GET | `/api/solicitudes` | Administrador, Analista, Jefatura |
| GET | `/api/solicitudes/{id}` | Administrador, Analista, Jefatura |
| POST | `/api/solicitudes` | Administrador, Analista |
| PUT | `/api/solicitudes/{id}` | Administrador, Analista |
| DELETE | `/api/solicitudes/{id}` | Administrador, Analista |
| GET | `/api/catalogos/familias` | Usuario autenticado |
| GET | `/api/catalogos/roles` | Administrador, Jefatura |
| GET | `/api/dashboard/resumen` | Administrador, Jefatura |

Los endpoints de candidatos y solicitudes permiten CRUD REST completo. La busqueda de trabajadores usa el mismo modelo de la base MySQL y acepta nombre, RUT, correo, cargo actual o familia.

## Pruebas

```powershell
.\mvnw.cmd test
```

Las pruebas de integracion usan H2 en modo MySQL y validan:

- Login JWT.
- Consulta autenticada de trabajadores.
- Restriccion de usuarios para Analista (403).
- CRUD de usuarios con rol Administrador.
- Disponibilidad de OpenAPI.
- Credenciales invalidas (401).

## Integracion con el frontend

El frontend conserva el proxy `/backend` hacia Apache/PHP y agrega:

```text
/api -> http://127.0.0.1:8081
```

El login del frontend realiza dos acciones:

1. Obtiene los tokens JWT desde Spring Boot.
2. Mantiene la sesion PHP heredada para los modulos que aun no fueron migrados.

Los tokens se guardan en `sessionStorage`. Las peticiones a `/api` envian `Authorization: Bearer`.

Modulos migrados a Spring en esta rama:

- Login/sesion JWT.
- CRUD de usuarios (pantalla Administrador).
- Catalogos de familias y cargos.
- Busqueda de trabajadores.

Los modulos de postulacion publica, solicitudes, evaluaciones, IA, correo, Calendar, Drive y OAuth continuan usando los endpoints PHP existentes mientras se completa la migracion. El frontend y ambos backends comparten la misma base MySQL.

## Cobertura de la rubrica

| Criterio | Implementacion en esta rama |
| --- | --- |
| IE3.1.1 Backend, base de datos, logica y modelos | Spring Boot, JPA, MySQL, servicios y repositorios; se reutiliza la base existente. |
| IE3.2.1 API REST, CRUD y Swagger | Controladores REST con GET/POST/PUT/DELETE, OpenAPI y Swagger UI. |
| IE3.2.2 Integracion backend-frontend | Proxy Vite `/api`, login JWT, usuarios, catalogos y trabajadores desde Spring. |
| IE3.3.1 Autenticacion con roles y JWT | Spring Security, JWT firmado, access/refresh token y roles. |
| IE3.3.2 Sesion en frontend | Tokens en `sessionStorage`, restauracion y refresh; sesion PHP conservada para modulos heredados. |
| IE3.3.3 Restricciones de acceso | Rutas y menus del frontend, `@PreAuthorize` en Spring y permisos en PHP. |
| IE3.1.2 Descripcion del backend | Este README y el modelo JPA documentan la arquitectura. |
| IE3.2.3 Explicacion de API y Swagger | Endpoints documentados y OpenAPI generado automaticamente. |
| IE3.2.4 Justificacion de integracion | Se explica el flujo Vite-proxy, JWT y la convivencia temporal con PHP. |
| IE3.3.4 Explicacion de JWT y roles | Login, refresh, claims, filtro JWT y roles documentados. |
| IE3.3.5 Explicacion de sesion frontend | Persistencia de tokens, refresh y restauracion documentados. |
| IE3.3.6 Explicacion de restricciones frontend | Matriz de permisos en controladores y rutas protegidas. |

## Estado de la migracion

Esta rama es una migracion incremental, no un reemplazo total del backend PHP. El objetivo es incorporar la arquitectura Spring Boot, JWT, Swagger/OpenAPI y CRUD REST sin romper los flujos que ya funcionan en `main`.

Pendiente de migrar a Spring:

- CRUD de candidatos y solicitudes desde las pantallas actuales.
- Evaluaciones y revision por Analista.
- Jefatura y decision final.
- IA/Gemini, Resend, Google Calendar, Drive y OAuth.
- Archivos CV y descargas.
- Reemplazo definitivo de las sesiones PHP por JWT en todos los modulos.
