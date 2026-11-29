-- Compatibilidad para bases locales creadas con el esquema legado basado en
-- `idEstado`. Conserva esas columnas y sus relaciones; las deja nullable
-- porque la aplicacion actual usa estados de texto.
--
-- Aplicar una sola vez antes de las migraciones del MVP. Solo agrega columnas
-- y permite postulaciones externas con idUsuario NULL.

SET NAMES utf8mb4;

ALTER TABLE candidato
    MODIFY idUsuario INT NULL,
    ADD COLUMN IF NOT EXISTS observaciones VARCHAR(500) NULL AFTER fechaSolicitud;

ALTER TABLE solicitudevaluacion
    MODIFY idEstado INT NULL,
    ADD COLUMN IF NOT EXISTS estadoSolicitudEvaluacion VARCHAR(20) NOT NULL DEFAULT 'pendiente' AFTER idEstado;

ALTER TABLE evaluacion
    MODIFY idEstado INT NULL,
    ADD COLUMN IF NOT EXISTS estadoEvaluacion VARCHAR(20) NOT NULL DEFAULT 'en_proceso' AFTER idEstado;
