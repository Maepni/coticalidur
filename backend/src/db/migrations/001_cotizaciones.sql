-- Migración 001: Tablas de cotizaciones
-- Ref: spec técnica §4 / especificación funcional §4

-- ============================================================
-- Tabla: cotizacion_secuencias
-- Controla el correlativo diario por empresa (FR-008)
-- ============================================================
CREATE TABLE IF NOT EXISTS cotizacion_secuencias (
  company_id    UUID    NOT NULL,
  fecha         DATE    NOT NULL,
  ultimo_numero INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (company_id, fecha)
);

-- ============================================================
-- Tabla: cotizaciones
-- ============================================================
CREATE TABLE IF NOT EXISTS cotizaciones (
  id                 UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id         UUID         NOT NULL,
  numero_pedido      VARCHAR(32)  NOT NULL,
  fecha_emision      DATE         NOT NULL,
  estado             VARCHAR(20)  NOT NULL DEFAULT 'draft',
  comentario_cliente TEXT,

  -- Snapshot de empresa en el momento de cotizar
  company_name       VARCHAR(255) NOT NULL,
  company_logo_url   TEXT,
  company_tagline    VARCHAR(255),
  company_address    TEXT,
  company_is_online  BOOLEAN      NOT NULL DEFAULT FALSE,
  company_email      VARCHAR(255),
  company_phone      VARCHAR(40),

  created_by         UUID         NOT NULL,
  created_at         TIMESTAMP    NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMP    NOT NULL DEFAULT NOW(),

  CONSTRAINT cotizaciones_numero_unico UNIQUE (company_id, numero_pedido),
  CONSTRAINT cotizaciones_estado_valido CHECK (estado IN ('draft', 'confirmada', 'cancelada')),
  CONSTRAINT cotizaciones_comentario_max CHECK (
    comentario_cliente IS NULL OR length(comentario_cliente) <= 500
  )
);

-- ============================================================
-- Tabla: cotizacion_items
-- ============================================================
CREATE TABLE IF NOT EXISTS cotizacion_items (
  id              UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  cotizacion_id   UUID           NOT NULL REFERENCES cotizaciones(id) ON DELETE CASCADE,
  producto_id     INTEGER        NOT NULL,
  codigo          VARCHAR(80)    NOT NULL,
  nombre          VARCHAR(255)   NOT NULL,
  marca           VARCHAR(120),
  modelo          VARCHAR(120),
  stock           INTEGER,
  precio_base     NUMERIC(12, 2) NOT NULL,
  oferta          NUMERIC(12, 2),
  precio_final    NUMERIC(12, 2) NOT NULL,
  oferta_aplicada BOOLEAN        NOT NULL DEFAULT FALSE,
  cantidad        NUMERIC(12, 2) NOT NULL,
  subtotal        NUMERIC(12, 2) NOT NULL,
  created_at      TIMESTAMP      NOT NULL DEFAULT NOW(),

  CONSTRAINT cotizacion_items_cantidad_positiva CHECK (cantidad > 0),
  CONSTRAINT cotizacion_items_precio_final_positivo CHECK (precio_final > 0),
  CONSTRAINT cotizacion_items_subtotal_no_negativo CHECK (subtotal >= 0)
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_cotizaciones_company_id ON cotizaciones (company_id);
CREATE INDEX IF NOT EXISTS idx_cotizaciones_fecha ON cotizaciones (fecha_emision);
CREATE INDEX IF NOT EXISTS idx_cotizacion_items_cotizacion ON cotizacion_items (cotizacion_id);
