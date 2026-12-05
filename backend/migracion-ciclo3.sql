-- Migración no destructiva para bases ya creadas antes del ciclo 3 (EFT).
-- Agrega la fecha de consentimiento en users y la tabla de cotizaciones.
-- Uso: docker compose exec -T db mysql -uroot -pautomarket_root < backend/migracion-ciclo3.sql
USE db_tienda_autos;

SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = 'db_tienda_autos' AND TABLE_NAME = 'users' AND COLUMN_NAME = 'consentimiento_en');
SET @sql := IF(@existe = 0, 'ALTER TABLE users ADD COLUMN consentimiento_en TIMESTAMP NULL', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS cotizaciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    celular VARCHAR(15) NOT NULL,
    auto_deseado VARCHAR(100) NOT NULL,
    sucursal VARCHAR(50) NOT NULL,
    consentimiento_en TIMESTAMP NOT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
