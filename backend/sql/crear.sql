-- Base de datos del sistema de informes (MySQL 8 o MariaDB, el que trae XAMPP).
-- La crea el comando "npm run preparar". Ejecutarlo de nuevo no borra nada,
-- pero vuelve a crear los productos iniciales que hayas eliminado.
--
-- En un hosting normalmente la base ya viene creada: en ese caso borra las dos
-- instrucciones siguientes (CREATE DATABASE y USE) e importa dentro de esa base.
CREATE DATABASE IF NOT EXISTS informes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE informes;

CREATE TABLE IF NOT EXISTS usuarios (
  id        INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  cedula    VARCHAR(10)  NOT NULL UNIQUE,
  nombre    VARCHAR(100) NOT NULL,
  correo    VARCHAR(150) NOT NULL,
  telefono  VARCHAR(10)  NOT NULL,
  clave     VARCHAR(255) NOT NULL,               -- cifrada, nunca el texto original
  rol       ENUM('trabajador','admin') NOT NULL DEFAULT 'trabajador',
  creado_en DATETIME     NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Se cambia desde la pantalla Productos. Los informes ya enviados conservan su precio.
-- activa = 0 significa que se quitó de la lista de los trabajadores.
CREATE TABLE IF NOT EXISTS tareas (
  id     VARCHAR(40)   NOT NULL PRIMARY KEY,
  nombre VARCHAR(80)   NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  unidad VARCHAR(30)   NOT NULL,
  plural VARCHAR(30)   NOT NULL,
  foto   VARCHAR(150)  NOT NULL,
  orden  INT           NOT NULL DEFAULT 0,
  activa TINYINT       NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Un informe por persona y por día.
CREATE TABLE IF NOT EXISTS informes (
  id             INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  usuario_id     INT NOT NULL,
  fecha          DATE NOT NULL,
  total          DECIMAL(14,2) NOT NULL,
  estado         ENUM('pendiente','pagado') NOT NULL DEFAULT 'pendiente',
  actualizado_en DATETIME NOT NULL,
  pagado_en      DATETIME NULL,
  pagado_por     INT NULL,
  UNIQUE (usuario_id, fecha),
  FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
  FOREIGN KEY (pagado_por) REFERENCES usuarios (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Las tareas de cada informe, con el precio que tenían al enviarlo.
CREATE TABLE IF NOT EXISTS informe_tareas (
  id         INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  informe_id INT NOT NULL,
  tarea_id   VARCHAR(40)   NOT NULL,
  nombre     VARCHAR(80)   NOT NULL,
  unidad     VARCHAR(30)   NOT NULL,
  plural     VARCHAR(30)   NOT NULL,
  precio     DECIMAL(10,2) NOT NULL,
  cantidad   DECIMAL(12,2) NOT NULL,
  personas   INT           NOT NULL,
  subtotal   DECIMAL(14,2) NOT NULL,
  UNIQUE (informe_id, tarea_id),
  FOREIGN KEY (informe_id) REFERENCES informes (id) ON DELETE CASCADE,
  FOREIGN KEY (tarea_id) REFERENCES tareas (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ingresos fallidos, para frenar a quien intente adivinar contraseñas.
CREATE TABLE IF NOT EXISTS intentos (
  id      INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  llave   VARCHAR(100) NOT NULL,
  momento INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO tareas (id, nombre, precio, unidad, plural, foto, orden) VALUES
  ('recoger-maxiesponja',     'Recoger maxiesponja',     260.00, 'paquete', 'paquetes', 'img/maxiesponja.jpg',     1),
  ('recoger-multiesponja-x1', 'Recoger multiesponja x1', 260.00, 'paquete', 'paquetes', 'img/multiesponja-x1.jpg', 2),
  ('plegar-x1',               'Plegar x1',                10.50, 'caja',    'cajas',    'img/plegar-x1.jpg',       3),
  ('recoger-x4',              'Recoger x4',              400.00, 'paquete', 'paquetes', 'img/multiesponja-x4.jpg', 4),
  ('embolsar-malla-x2',       'Embolsar malla x2',       600.00, 'paquete', 'paquetes', 'img/malla-x2.jpg',        5),
  ('despicar',                'Despicar',                  2.50, 'esponja', 'esponjas', 'img/despicar.jpg',        6),
  ('coser',                   'Coser',                    11.25, 'esponja', 'esponjas', 'img/coser.jpg',           7);

-- Consultas listas para abrir en phpMyAdmin, Excel o Power BI.
CREATE OR REPLACE VIEW ganancia_por_dia AS
  SELECT i.fecha, u.cedula, u.nombre, i.total, i.estado, i.pagado_en
  FROM informes i JOIN usuarios u ON u.id = i.usuario_id;

-- Si una tarea se hizo entre varios, cada informe cuenta solo su parte.
CREATE OR REPLACE VIEW produccion_por_tarea AS
  SELECT i.fecha, t.nombre AS tarea, SUM(t.cantidad / t.personas) AS cantidad, SUM(t.subtotal) AS ganancia
  FROM informe_tareas t JOIN informes i ON i.id = t.informe_id
  GROUP BY i.fecha, t.nombre;
