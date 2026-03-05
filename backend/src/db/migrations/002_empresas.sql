-- Migración 002: Tabla de empresas (instancias de cotigo)
-- Ref: spec funcional §2, §17.3 CF-02 — snapshot de empresa en cotización.
-- NFR-003: aislamiento por empresa (company_id en todas las entidades).

CREATE TABLE IF NOT EXISTS empresas (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre              VARCHAR(255)  NOT NULL,
  logo_url            TEXT,
  tagline             VARCHAR(255),
  email               VARCHAR(255),
  telefono            VARCHAR(40),
  direccion           TEXT,
  -- FR-010: si true, la dirección no se muestra en el PDF
  es_comercio_online  BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMP     NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_empresas_id ON empresas (id);
