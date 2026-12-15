SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS trabajador (
    idTrabajador INT NOT NULL AUTO_INCREMENT,
    rut VARCHAR(12) NOT NULL,
    nombres VARCHAR(50) NOT NULL,
    apellidoPaterno VARCHAR(25) NOT NULL,
    apellidoMaterno VARCHAR(25) NOT NULL,
    correo VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    idCargo INT NOT NULL,
    unidad VARCHAR(100) NOT NULL,
    fechaIngreso DATE NULL,
    estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
    creadoEn DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (idTrabajador),
    UNIQUE KEY uq_trabajador_rut (rut),
    UNIQUE KEY uq_trabajador_correo (correo),
    KEY idx_trabajador_cargo (idCargo),
    KEY idx_trabajador_estado (estado),
    CONSTRAINT fk_trabajador_cargo
        FOREIGN KEY (idCargo) REFERENCES cargo (idCargo)
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE candidato
    ADD COLUMN IF NOT EXISTS idTrabajador INT NULL AFTER idUsuario;

ALTER TABLE candidato
    ADD KEY IF NOT EXISTS idx_candidato_trabajador (idTrabajador);

INSERT INTO trabajador
    (rut, nombres, apellidoPaterno, apellidoMaterno, correo, telefono, idCargo, unidad, fechaIngreso, estado)
VALUES
    ('12.345.678-9', 'Juan Carlos', 'Pérez', 'Soto', 'juan.perez@aquachile.cl', '+56912340001', 1, 'Centro de Piscicultura Río Blanco', '2019-03-11', 'activo'),
    ('13.456.789-0', 'María José', 'González', 'Rojas', 'maria.gonzalez@aquachile.cl', '+56912340002', 5, 'Centro de Mar Calbuco', '2021-07-19', 'activo'),
    ('14.567.890-1', 'Pedro Antonio', 'Muñoz', 'Díaz', 'pedro.munoz@aquachile.cl', '+56912340003', 11, 'Planta Puerto Montt', '2018-01-08', 'activo'),
    ('15.678.901-2', 'Camila Andrea', 'Fernández', 'Torres', 'camila.fernandez@aquachile.cl', '+56912340004', 16, 'Planta Puerto Montt', '2022-05-23', 'activo'),
    ('16.789.012-3', 'Sebastián Ignacio', 'Herrera', 'Silva', 'sebastian.herrera@aquachile.cl', '+56912340005', 21, 'Planta Chiloé', '2020-09-14', 'activo'),
    ('17.890.123-4', 'Daniela Paz', 'Morales', 'Castro', 'daniela.morales@aquachile.cl', '+56912340006', 25, 'Centro de Distribución Puerto Montt', '2023-02-06', 'activo'),
    ('18.901.234-5', 'Felipe Andrés', 'Ramírez', 'Vega', 'felipe.ramirez@aquachile.cl', '+56912340007', 29, 'Oficina Central Puerto Montt', '2021-11-02', 'activo'),
    ('19.012.345-6', 'Valentina Soledad', 'Ortiz', 'Fuentes', 'valentina.ortiz@aquachile.cl', '+56912340008', 32, 'Oficina Central Puerto Montt', '2017-06-12', 'activo'),
    ('20.123.456-7', 'Jorge Luis', 'Alvarado', 'Retamal', 'jorge.alvarado@aquachile.cl', '+56912340009', 7, 'Centro de Mar Calbuco', '2016-04-18', 'activo'),
    ('21.234.567-8', 'Andrea Carolina', 'Rojas', 'Méndez', 'andrea.rojas@aquachile.cl', '+56912340010', 14, 'Planta Puerto Montt', '2024-08-01', 'activo')
ON DUPLICATE KEY UPDATE
    nombres = VALUES(nombres),
    apellidoPaterno = VALUES(apellidoPaterno),
    apellidoMaterno = VALUES(apellidoMaterno),
    telefono = VALUES(telefono),
    idCargo = VALUES(idCargo),
    unidad = VALUES(unidad),
    fechaIngreso = VALUES(fechaIngreso),
    estado = VALUES(estado);
