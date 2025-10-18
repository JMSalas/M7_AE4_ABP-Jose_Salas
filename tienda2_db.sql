-- *** TABLAS MODIFICADAS Y ACTUALIZADAS ***

-- 1. Tabla de Clientes (con ID como PK y RUT único)
CREATE TABLE clientes (
    cliente_id SERIAL PRIMARY KEY,     -- Nuevo ID único como Clave Primaria
    rut VARCHAR(12) UNIQUE NOT NULL,   -- El RUT ahora es único, pero no PK
    nombre VARCHAR(100) NOT NULL
);

------------------------------------------------

-- 2. Tabla de Productos (con control de Stock)
CREATE TABLE productos (
    producto_id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    precio NUMERIC(10, 2) NOT NULL CHECK (precio >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0) -- Campo para el control de inventario, por defecto 0
);

------------------------------------------------

-- 3. Tabla de Pedidos (Ahora referencia a cliente_id)
CREATE TABLE pedidos (
    pedido_id SERIAL PRIMARY KEY,
    cliente_id INTEGER NOT NULL, -- Referencia al nuevo cliente_id de la tabla clientes
    fecha_pedido DATE NOT NULL DEFAULT CURRENT_DATE,
    
    -- Restricción de clave foránea que enlaza el pedido con el cliente
    FOREIGN KEY (cliente_id) REFERENCES clientes (cliente_id)
);

------------------------------------------------

-- 4. Tabla de Detalles del Pedido (Sin cambios, sigue relacionando Productos con Pedidos)
CREATE TABLE detalles_pedido (
    detalle_id SERIAL PRIMARY KEY,
    pedido_id INTEGER NOT NULL,
    producto_id INTEGER NOT NULL,
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    
    -- Restricciones de clave foránea
    FOREIGN KEY (pedido_id) REFERENCES pedidos (pedido_id),
    FOREIGN KEY (producto_id) REFERENCES productos (producto_id),
    
    -- Asegura que un mismo producto no se repita en el mismo pedido
    UNIQUE (pedido_id, producto_id)
);