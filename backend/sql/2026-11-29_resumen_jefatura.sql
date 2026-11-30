-- Resumen ejecutivo de Jefatura generado con IA.
-- Migracion aditiva: conserva entrevistas y decisiones existentes.

SET NAMES utf8mb4;

ALTER TABLE entrevista_solicitud
    ADD COLUMN resumenJefatura LONGTEXT NULL AFTER criteriosAnalisis,
    ADD COLUMN resumenGeneradoEn DATETIME NULL AFTER resumenJefatura,
    ADD COLUMN resumenGeneradoPor INT NULL AFTER resumenGeneradoEn;
