-- Borrar la base de datos si ya existe y crearla de cero
DROP DATABASE IF EXISTS skillswap;
CREATE DATABASE skillswap;
USE skillswap;

-- 1. Tabla de Usuarios
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(120) NOT NULL UNIQUE,
    contraseña VARCHAR(255) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    rol ENUM('CLIENTE', 'ADMIN') DEFAULT 'CLIENTE',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabla de Habilidades
CREATE TABLE habilidades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_dueno INT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    categoria VARCHAR(50),
    descripcion TEXT,
    FOREIGN KEY (id_dueno) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- 3. Tabla de Mensajes
CREATE TABLE mensajes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emisor_id INT NOT NULL,
    receptor_id INT NOT NULL,
    habilidad_id INT NOT NULL,
    texto TEXT NOT NULL,
    leido TINYINT(1) DEFAULT 0,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emisor_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (receptor_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (habilidad_id) REFERENCES habilidades(id) ON DELETE CASCADE
);

-- (Opcional) Insertar un usuario Administrador por defecto
INSERT INTO usuarios (nombre, email, contraseña, rol) 
VALUES ('Admin SkillSwap', 'admin@skillswap.com', 'admin123', 'ADMIN');

// Abrir  la terminal  y ejecutar el siguiente comando para importar la base de datos:
// mysql -u root -P 3307 < database.sql