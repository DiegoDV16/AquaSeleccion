SET NAMES utf8mb4;

ALTER TABLE solicitudevaluacion
    ADD COLUMN IF NOT EXISTS idEventoGoogle VARCHAR(255) NULL AFTER fechaAsignacion,
    ADD COLUMN IF NOT EXISTS urlMeet VARCHAR(500) NULL AFTER idEventoGoogle,
    ADD COLUMN IF NOT EXISTS fechaEntrevista DATE NULL AFTER urlMeet,
    ADD COLUMN IF NOT EXISTS horaEntrevista TIME NULL AFTER fechaEntrevista,
    ADD COLUMN IF NOT EXISTS estadoReserva VARCHAR(30) NOT NULL DEFAULT 'sin_reserva' AFTER horaEntrevista,
    ADD COLUMN IF NOT EXISTS reservaActualizadaEn DATETIME NULL AFTER estadoReserva;

ALTER TABLE solicitudevaluacion
    ADD KEY IF NOT EXISTS idx_solicitud_reserva (estadoReserva);
