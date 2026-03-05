-- Migración 000: Schema base GPC (tablas de productos)
-- Fuente: especificacion-detallada-cotigo-v1.0.md §4 y §15
-- Usar IF NOT EXISTS en todo para que sea re-ejecutable de forma segura.

-- ============================================================
-- Tabla: categorias
-- ============================================================
CREATE TABLE IF NOT EXISTS categorias (
  id             SERIAL       PRIMARY KEY,
  nombre         VARCHAR(50)  NOT NULL UNIQUE,
  es_ninguna     BOOLEAN      NOT NULL DEFAULT FALSE,
  fecha_creacion TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Tabla: subcategorias
-- ============================================================
CREATE TABLE IF NOT EXISTS subcategorias (
  id             SERIAL      PRIMARY KEY,
  categoria_id   INTEGER     NOT NULL REFERENCES categorias(id) ON DELETE CASCADE,
  nombre         VARCHAR(50) NOT NULL,
  es_ninguna     BOOLEAN     NOT NULL DEFAULT FALSE,
  fecha_creacion TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT subcategorias_nombre_unico_por_categoria UNIQUE (categoria_id, nombre)
);

-- ============================================================
-- Tabla: productos
-- ============================================================
CREATE TABLE IF NOT EXISTS productos (
  id                    SERIAL          PRIMARY KEY,
  codigo                VARCHAR(50)     NOT NULL UNIQUE,
  nombre                VARCHAR(200)    NOT NULL,
  categoria_id          INTEGER         REFERENCES categorias(id) ON DELETE SET NULL,
  subcategoria_id       INTEGER         REFERENCES subcategorias(id) ON DELETE SET NULL,
  precio                DECIMAL(10, 2)  NOT NULL,
  oferta                DECIMAL(10, 2),
  stock                 INTEGER         DEFAULT 0,
  marca                 VARCHAR(100),
  modelo                VARCHAR(100),
  imagen_url            VARCHAR(500)    NOT NULL DEFAULT '',
  cloudinary_public_id  VARCHAR(500),
  descripcion           TEXT,
  fecha_creacion        TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT productos_precio_positivo        CHECK (precio > 0),
  CONSTRAINT productos_oferta_positiva        CHECK (oferta IS NULL OR oferta > 0),
  CONSTRAINT productos_oferta_menor_precio    CHECK (oferta IS NULL OR oferta < precio),
  CONSTRAINT productos_stock_no_negativo      CHECK (stock IS NULL OR stock >= 0)
);

-- ============================================================
-- Trigger: actualizar fecha_actualizacion automáticamente
-- ============================================================
CREATE OR REPLACE FUNCTION set_fecha_actualizacion()
RETURNS TRIGGER AS $$
BEGIN
  NEW.fecha_actualizacion = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_productos_fecha_actualizacion'
  ) THEN
    CREATE TRIGGER trg_productos_fecha_actualizacion
      BEFORE UPDATE ON productos
      FOR EACH ROW EXECUTE FUNCTION set_fecha_actualizacion();
  END IF;
END $$;

-- ============================================================
-- Función: get_next_codigo() — genera el próximo código disponible
-- ============================================================
CREATE OR REPLACE FUNCTION get_next_codigo(prefix TEXT DEFAULT 'PROD')
RETURNS TEXT AS $$
DECLARE
  next_val INTEGER;
BEGIN
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(codigo FROM LENGTH(prefix) + 2) AS INTEGER)
  ), 0) + 1
  INTO next_val
  FROM productos
  WHERE codigo LIKE prefix || '-%'
    AND SUBSTRING(codigo FROM LENGTH(prefix) + 2) ~ '^[0-9]+$';

  RETURN prefix || '-' || LPAD(next_val::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- Nota: sin datos semilla. Esta migración solo crea estructura.
-- Los datos de GPC (categorias, subcategorias, productos) son gestionados por el sistema GPC.
