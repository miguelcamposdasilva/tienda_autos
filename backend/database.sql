CREATE DATABASE IF NOT EXISTS db_tienda_autos CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE db_tienda_autos;

-- Tabla de Usuarios (con Roles)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100),
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'USER',
    consentimiento_en TIMESTAMP NULL -- fecha en que aceptó la política de privacidad (Ley 21.719)
);

-- Insertar Admin por defecto (contraseña "admin123" almacenada como hash bcrypt)
INSERT IGNORE INTO users (nombre, email, password, role)
VALUES ('Super Admin', 'admin@automarket.com', '$2b$10$ZVtQUeeykCVIa3ZHTXt0NeNnDRvCz9x8/v89txUZjJDtPXumc2I6.', 'ADMIN');

-- Tabla de Autos (Para el CRUD)
CREATE TABLE IF NOT EXISTS autos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    marca VARCHAR(50) NOT NULL,
    modelo VARCHAR(50) NOT NULL,
    annio INT NOT NULL,
    precio INT NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    imagen VARCHAR(500), -- URL de la imagen
    descripcion TEXT,
    activo TINYINT(1) NOT NULL DEFAULT 1,
  	creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Solicitudes de cotización (REQ-FUNC-10), consultables por el equipo comercial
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
