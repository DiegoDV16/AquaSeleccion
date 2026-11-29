-- Flujo de entrevista, revision de Analista y decision de Jefatura.
-- Migracion aditiva: conserva solicitudes y evaluaciones existentes.

SET NAMES utf8mb4;

ALTER TABLE solicitudevaluacion
    MODIFY estadoSolicitudEvaluacion VARCHAR(32) NOT NULL DEFAULT 'pendiente';

ALTER TABLE historialsolicitudes
    MODIFY estado VARCHAR(32) NOT NULL;

CREATE TABLE IF NOT EXISTS entrevista_solicitud (
    idSolicitudEvaluacion INT NOT NULL,
    rutaAudio VARCHAR(255) NOT NULL,
    nombreOriginal VARCHAR(255) NOT NULL,
    tipoMime VARCHAR(100) NOT NULL,
    tamanioBytes BIGINT UNSIGNED NOT NULL,
    segmentos LONGTEXT NULL,
    transcripcion LONGTEXT NULL,
    hablantePostulante VARCHAR(40) NULL,
    consentimiento TINYINT(1) NOT NULL DEFAULT 0,
    analisisJson LONGTEXT NULL,
    preguntasSugeridas TEXT NULL,
    criteriosAnalisis TEXT NULL,
    actualizadoEn DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (idSolicitudEvaluacion),
    CONSTRAINT fk_entrevista_solicitud
        FOREIGN KEY (idSolicitudEvaluacion)
        REFERENCES solicitudevaluacion (idSolicitudEvaluacion)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS revision_analista (
    idSolicitudEvaluacion INT NOT NULL,
    idUsuario INT NOT NULL,
    decision VARCHAR(20) NOT NULL,
    preguntasConfirmadas TEXT NOT NULL,
    observaciones VARCHAR(1000) NOT NULL,
    actualizadoEn DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (idSolicitudEvaluacion),
    CONSTRAINT fk_revision_analista_solicitud
        FOREIGN KEY (idSolicitudEvaluacion)
        REFERENCES solicitudevaluacion (idSolicitudEvaluacion)
        ON DELETE CASCADE,
    CONSTRAINT fk_revision_analista_usuario
        FOREIGN KEY (idUsuario)
        REFERENCES usuario (idUsuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS decision_jefatura (
    idSolicitudEvaluacion INT NOT NULL,
    idUsuario INT NOT NULL,
    decision VARCHAR(20) NOT NULL,
    observaciones VARCHAR(1000) NOT NULL,
    decididoEn DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (idSolicitudEvaluacion),
    CONSTRAINT fk_decision_jefatura_solicitud
        FOREIGN KEY (idSolicitudEvaluacion)
        REFERENCES solicitudevaluacion (idSolicitudEvaluacion)
        ON DELETE CASCADE,
    CONSTRAINT fk_decision_jefatura_usuario
        FOREIGN KEY (idUsuario)
        REFERENCES usuario (idUsuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS evaluador_google_oauth (
    idUsuario INT NOT NULL,
    correoGoogle VARCHAR(254) NOT NULL,
    refreshTokenCifrado TEXT NOT NULL,
    actualizadoEn DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (idUsuario),
    CONSTRAINT fk_evaluador_google_usuario
        FOREIGN KEY (idUsuario)
        REFERENCES usuario (idUsuario)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
