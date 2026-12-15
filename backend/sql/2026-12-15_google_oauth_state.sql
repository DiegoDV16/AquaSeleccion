-- Estado OAuth de Google de un solo uso.
-- Permite completar el callback sin depender de que la cookie de sesion
-- sobreviva al cambio de host entre la app y el redirect de Google.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS google_oauth_state (
    state CHAR(64) NOT NULL,
    idEvaluador INT NOT NULL,
    idSolicitud INT NOT NULL,
    frontendUrl VARCHAR(255) NOT NULL,
    expira DATETIME NOT NULL,
    usadoEn DATETIME NULL,
    creadoEn DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (state),
    KEY idx_google_oauth_state_expira (expira),
    CONSTRAINT fk_google_oauth_state_evaluador
        FOREIGN KEY (idEvaluador) REFERENCES usuario (idUsuario)
        ON DELETE CASCADE,
    CONSTRAINT fk_google_oauth_state_solicitud
        FOREIGN KEY (idSolicitud) REFERENCES solicitudevaluacion (idSolicitudEvaluacion)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
