# Especificación Técnica: Cotigo (Cotizador de Productos)

**Estado del documento:** Draft
**Versión:** 1.0
**Autor:** Requirements Analyst AI / Technical Specification
**Fecha:** 2026-03-02
**Revisores:** Pendiente
**Última actualización:** 2026-03-02

## Resumen Ejecutivo

Este documento define el diseño técnico para implementar **cotigo**, un proyecto independiente de cotización que consume la base de datos de productos mantenida desde GPC (modelo multi-instancia por cliente con Neon). La solución cubre flujo de cotización en escritorio y móvil, exportación a PDF y envío práctico por WhatsApp mediante enlace `wa.me` con mensaje prellenado.

**Problema:** GPC resuelve la carga y gestión amigable de productos, pero se requiere un sistema aparte para cotizar y compartir propuestas comerciales.
**Solución:** Construir cotigo como aplicación separada, conectada a la misma base de productos, con reglas de precio/oferta, soporte de productos sin stock, numeración por empresa y PDF estructurado.
**Impacto:** Reducción de tiempo de preparación de cotizaciones y estandarización del envío al cliente.

---

## 1. Contexto

### 1.1 Situación actual
La base compartida por GPC/cotigo ya dispone de tablas base:
- `Categorias(id, nombre, es_ninguna, fecha_creacion)`
- `Subcategorias(id, categoria_id, nombre, es_ninguna, fecha_creacion)`
- `Productos(id, codigo, nombre, categoria_id, subcategoria_id, precio, oferta, stock, marca, modelo, image_url, cloudinary_public_id, descripcion, fecha_creacion, fecha_actualizacion)`

### 1.2 Necesidad
Construir cotizador adaptable por empresa (instancia cliente), con salida PDF y envío por WhatsApp, manteniendo compatibilidad con esquema actual.

### 1.3 Objetivos
- Objetivo principal: Crear y compartir cotizaciones desde cotigo en flujo web unificado (desktop/mobile).
- Objetivos secundarios:
  - Aplicar reglas de precio final de forma automática y auditada.
  - Mantener experiencia consistente en PDF.
  - Permitir evolución por empresa vía cambios de BD + código.

### 1.4 No objetivos (v1)
- Envío automático por WhatsApp Business API.
- Configurador no-code de columnas dinámicas en tiempo real.

---

## 2. Requisitos Técnicos

### 2.1 Requisitos funcionales técnicos (resumen)
- FR-001: Contexto de empresa obligatoria para cotizar.
- FR-002: Búsqueda y agregado de productos por código/nombre/categoría/subcategoría.
- FR-003: Precio final: `oferta` si `oferta > 0 AND oferta < precio`; si no, `precio`.
- FR-004: Si `stock = 0`, producto visible y cotizable con etiqueta superior `Agotado`.
- FR-005: Permitir `cantidad > stock` sin mostrar advertencias en UI/PDF.
- FR-006: Persistir cotización con folio `COT-YYYYMMDD-0001` (secuencia por empresa y día).
- FR-007: Exportar PDF con datos obligatorios y dirección condicional.
- FR-008: Compartir por WhatsApp vía `wa.me`; adjunto de PDF manual por usuario.
- FR-009: Soporte a columnas extra por empresa mediante migración y ajuste de código.
- FR-010: Flujo completo en escritorio y móvil.

### 2.2 Requisitos no funcionales técnicos
- Rendimiento: búsqueda p95 <= 300ms; PDF <= 5s (hasta 100 líneas).
- Seguridad: aislamiento por instancia y control de acceso autenticado.
- Disponibilidad: objetivo >= 99.0% mensual para endpoints de cotización.
- Observabilidad: logs de crear/editar/exportar/compartir con actor y timestamp.
- Mantenibilidad: cambios de columnas por proceso formal de migración + release de código.

---

## 3. Arquitectura del Sistema

### 3.1 Arquitectura de alto nivel

```text
React/Vite (Desktop + Mobile)
        |
        v
Node.js + Express (API cotigo)
        |
        +--> Módulo Cotizaciones
        |      - reglas de precio
        |      - numeración por instancia/día
        |      - generación PDF
        |
        +--> Lectura de Productos (fuente de datos cargada desde GPC)
        |
        v
Neon PostgreSQL
```

### 3.2 Componentes

Frontend:
- `QuotationPage`: pantalla principal de cotización.
- `ProductPicker`: búsqueda, filtros y selección de productos.
- `QuoteLineTable`: edición de cantidad y cálculo de subtotales.
- `QuoteSummary`: totales, comentario, acciones de guardar/exportar/compartir.
- `PdfPreviewAction`: disparador de exportación PDF.
- `WhatsappShareAction`: abre `wa.me` con texto prellenado.

Backend:
- `QuotationController`: CRUD de cotizaciones.
- `QuotationService`: lógica de negocio (precio final, secuencia, validaciones).
- `QuotationPdfService`: serialización de datos + render PDF.
- `ProductsReadService`: consulta de productos por empresa activa.
- `AuditLogService`: registro de operaciones críticas.

Base de datos (nuevas entidades sugeridas):
- `cotizaciones`
- `cotizacion_items`
- `cotizacion_secuencias` (o estrategia equivalente para secuencia diaria por instancia)

---

## 4. Modelo de Datos

> Nota: los nombres pueden ajustarse al estándar real del proyecto; el objetivo aquí es fijar estructura técnica mínima.

### 4.1 Tabla `cotizaciones`

```sql
CREATE TABLE cotizaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  numero_pedido VARCHAR(32) NOT NULL,
  fecha_emision DATE NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'draft',
  comentario_cliente TEXT,
  company_name VARCHAR(255) NOT NULL,
  company_logo_url TEXT,
  company_tagline VARCHAR(255),
  company_address TEXT,
  company_is_online BOOLEAN NOT NULL DEFAULT FALSE,
  company_email VARCHAR(255),
  company_phone VARCHAR(40),
  created_by UUID NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, numero_pedido)
);
```

### 4.2 Tabla `cotizacion_items`

```sql
CREATE TABLE cotizacion_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cotizacion_id UUID NOT NULL REFERENCES cotizaciones(id) ON DELETE CASCADE,
  producto_id UUID NOT NULL,
  codigo VARCHAR(80) NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  marca VARCHAR(120),
  modelo VARCHAR(120),
  stock INTEGER,
  precio_base NUMERIC(12,2) NOT NULL,
  oferta NUMERIC(12,2),
  precio_final NUMERIC(12,2) NOT NULL,
  oferta_aplicada BOOLEAN NOT NULL DEFAULT FALSE,
  cantidad NUMERIC(12,2) NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### 4.3 Tabla `cotizacion_secuencias` (opción recomendada)

```sql
CREATE TABLE cotizacion_secuencias (
  company_id UUID NOT NULL,
  fecha DATE NOT NULL,
  ultimo_numero INTEGER NOT NULL,
  PRIMARY KEY (company_id, fecha)
);
```

### 4.4 Regla de precio final (función de dominio)

```ts
function calcularPrecioFinal(precio: number, oferta: number | null): {
  precioFinal: number;
  ofertaAplicada: boolean;
} {
  const ofertaValida = oferta != null && oferta > 0 && oferta < precio;
  return ofertaValida
    ? { precioFinal: oferta, ofertaAplicada: true }
    : { precioFinal: precio, ofertaAplicada: false };
}
```

---

## 5. Diseño de API

### 5.1 Endpoints

`POST /api/cotizaciones`
- Descripción: crear cotización.
- Requiere: contexto de empresa y autenticación.
- Request (ejemplo):

```json
{
  "comentarioCliente": "Favor confirmar tiempo de entrega",
  "items": [
    { "productoId": "uuid-1", "cantidad": 3 },
    { "productoId": "uuid-2", "cantidad": 8 }
  ]
}
```

- Response (201):

```json
{
  "id": "uuid-cot",
  "numeroPedido": "COT-20260302-0007",
  "fechaEmision": "2026-03-02",
  "total": 1540.50
}
```

`GET /api/cotizaciones/:id`
- Descripción: obtener detalle completo para edición o vista.

`GET /api/cotizaciones/:id/pdf`
- Descripción: generar/descargar PDF.
- Response: `application/pdf`.

`POST /api/cotizaciones/:id/share/whatsapp-link`
- Descripción: devolver URL `wa.me` prellenada.
- Response (200):

```json
{
  "url": "https://wa.me/51999999999?text=Cotizacion%20COT-20260302-0007..."
}
```

`GET /api/productos/cotizador`
- Descripción: consulta de productos para cotizar con filtros.
- Query: `q`, `categoriaId`, `subcategoriaId`, `limit`, `offset`.

### 5.2 Contrato de error

```json
{
  "error": {
    "code": "TENANT_CONTEXT_REQUIRED",
    "message": "Debe seleccionar una empresa antes de cotizar",
    "correlationId": "req-123"
  }
}
```

### 5.3 Códigos de error clave
- `TENANT_CONTEXT_REQUIRED` (400)
- `PRODUCT_NOT_FOUND` (404)
- `QUOTE_NOT_FOUND` (404)
- `UNAUTHORIZED` (401)
- `FORBIDDEN_COMPANY_ACCESS` (403)
- `QUOTE_SEQUENCE_CONFLICT` (409)

---

## 6. Especificación del PDF

### 6.1 Encabezado obligatorio
- Nombre de la empresa.
- Logo.
- Tagline.
- Número de pedido.
- Fecha.

### 6.2 Cuerpo
- Lista de productos (código, nombre, marca, modelo, cantidad, precio final, subtotal).
- Indicador `Offer applied` cuando corresponda.
- Estado `Agotado` cuando `stock = 0`.

### 6.3 Pie/metadata
- Comentario del cliente.
- Email (si existe).
- Número de celular.
- Dirección solo si `company_is_online = false` y existe dirección.

### 6.4 Reglas visuales
- Plantilla única responsive-friendly pero orientada a impresión A4.
- Tamaño de fuente mínimo recomendado: 10pt.
- Paginación automática para más de una hoja.

---

## 7. Flujo WhatsApp

1. Usuario guarda o abre cotización existente.
2. Usuario genera PDF.
3. Usuario selecciona "Compartir por WhatsApp".
4. Frontend solicita URL de `wa.me` al backend.
5. Frontend abre nueva pestaña con enlace.
6. Usuario adjunta manualmente el PDF en WhatsApp.

Mensaje base recomendado:
`Hola, te compartimos la cotización {numeroPedido} de {companyName}.`

---

## 8. Estrategia para columnas extra por empresa

### 8.1 Enfoque seleccionado (v1)
- Se agregan columnas en Neon.
- Se adapta backend (queries, serialización, validación).
- Se adapta frontend (render en tabla/tarjeta/PDF).

### 8.2 Proceso técnico mínimo
1. Crear migración SQL por cliente/release.
2. Actualizar modelos DTO/backend.
3. Exponer columnas nuevas en endpoint de productos para cotizador.
4. Ajustar render en UI y PDF.
5. Agregar pruebas de regresión para empresas sin esa columna.

### 8.3 Compatibilidad
- Si columna no existe para una instancia cliente, sistema debe continuar sin romper flujo (default nulo o no render).

---

## 9. Seguridad y Multi-tenancy

- Todo endpoint de cotización valida `company_id` desde contexto autenticado de la instancia.
- Prohibido usar `company_id` recibido directamente desde body sin validación de sesión.
- Auditoría de eventos: crear, editar, exportar PDF, generar link WhatsApp.
- Sanitización de comentario del cliente para evitar inyección de contenido en PDF.

---

## 10. Rendimiento y Observabilidad

Métricas sugeridas:
- `quote_create_latency_ms` (p50/p95/p99)
- `quote_pdf_generation_ms`
- `quote_search_latency_ms`
- `quote_create_error_rate`
- `quote_whatsapp_link_requests`

Logs mínimos:
- `event`: `quote_created | quote_updated | quote_pdf_exported | quote_whatsapp_link_generated`
- `companyId`, `quoteId`, `userId`, `correlationId`, `timestamp`.

---

## 11. Plan de Implementación

### Fase 1: Backend base (1 semana)
- Crear tablas de cotización.
- Implementar creación/consulta de cotización.
- Implementar secuencia `COT-YYYYMMDD-XXXX` por instancia/día.

### Fase 2: Frontend cotizador (1 semana)
- Pantalla cotizador responsive.
- Búsqueda/agregado/edición de ítems.
- Aplicación de reglas de precio/oferta/agotado.

### Fase 3: PDF + WhatsApp (1 semana)
- Exportación PDF.
- Endpoint de `wa.me`.
- Flujo de compartir en UI.

### Fase 4: Hardening (3-4 días)
- Pruebas E2E de escritorio/móvil.
- Pruebas de concurrencia en secuencia.
- Ajustes de rendimiento y logs.

---

## 12. Estrategia de Pruebas

Pruebas unitarias:
- Regla de precio final.
- Formato de número de pedido.
- Lógica de dirección condicional en PDF.

Pruebas de integración:
- Aislamiento por empresa/instancia.
- Persistencia de cotización e ítems.
- Generación PDF con campos obligatorios.

Pruebas E2E:
- Crear cotización desde búsqueda.
- Producto `stock=0` con etiqueta `Agotado`.
- `cantidad > stock` sin advertencias.
- Compartir por WhatsApp (`wa.me`).

---

## 13. Riesgos y Mitigación

- Riesgo: colisión de secuencia en alta concurrencia.
  - Mitigación: transacción + lock por empresa/fecha.

- Riesgo: discrepancias PDF vs UI.
  - Mitigación: snapshots de PDF + pruebas de contrato de datos.

- Riesgo: evolución de columnas por empresa rompe compatibilidad.
  - Mitigación: defaults nulos, feature flags de render y pruebas cross-instancia.

---

## 14. Criterios de Éxito

- 100% de FR Must Have implementados.
- Regla de precio final y oferta validada por pruebas unitarias.
- Secuencia de pedido única por empresa/día validada bajo concurrencia.
- Flujo completo desktop/móvil funcional (crear, PDF, WhatsApp).
- Sin mezcla de datos dentro de una misma instancia en pruebas de seguridad y acceso.

---

## 15. Referencias

- [SRS v1](/home/mapins/Escritorio/cotigo/docs/requirements/srs/srs-gpc-quotation-v1.0.md)
- [Functional Requirements](/home/mapins/Escritorio/cotigo/docs/requirements/functional/functional-requirements-quotation-20260302.md)
- [Non-Functional Requirements](/home/mapins/Escritorio/cotigo/docs/requirements/non-functional/non-functional-requirements-20260302.md)
- [Traceability Matrix](/home/mapins/Escritorio/cotigo/docs/requirements/traceability-matrix-20260302.md)
