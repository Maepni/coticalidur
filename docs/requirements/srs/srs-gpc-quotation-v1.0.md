# Software Requirements Specification (SRS)

Project: GPC Product Quotation System
Version: 1.0
Date: 2026-03-02
Author: Requirements Analyst AI

## 1. Introduction

### 1.1 Purpose
Define functional and non-functional requirements for a quotation module integrated with the existing GPC product management system.

### 1.2 Scope
In scope:
- Multi-tenant quotation workflow using existing `Categorias`, `Subcategorias`, `Productos` tables.
- Desktop and mobile responsive quotation UI.
- PDF generation for quotations.
- WhatsApp sharing via `wa.me` prefilled message.
- Tenant-specific additional product columns supported through Neon DB schema + application code changes.

Out of scope (v1):
- Automatic WhatsApp Business API send.
- No-code admin UI for dynamic column configuration.

### 1.3 Definitions
- Tenant: Company account in GPC.
- Valid offer: `oferta > 0` and `oferta < precio`.
- Final price: `oferta` if valid, otherwise `precio`.

## 2. System Overview

### 2.1 Existing Product Data Model
- Categorias(id, nombre, es_ninguna, fecha_creacion)
- Subcategorias(id, categoria_id, nombre, es_ninguna, fecha_creacion)
- Productos(id, codigo, nombre, categoria_id, subcategoria_id, precio, oferta, stock, marca, modelo, image_url, cloudinary_public_id, descripcion, fecha_creacion, fecha_actualizacion)

### 2.2 Target Users
- Sales/operator users creating quotations.
- Company admins managing products and sending quotations.

### 2.3 Platforms
- Web desktop.
- Web mobile.

## 3. Functional Requirements

- FR-001 Tenant Context Selection.
- FR-002 Product Search/Filter and Add to Quote.
- FR-003 Final Price Rule and Offer Indicator.
- FR-004 Stock-0 Visual Rule.
- FR-005 Quantity Editing (including quantity > stock).
- FR-006 Quote Save and Quote Numbering.
- FR-007 PDF Generation.
- FR-008 WhatsApp Share Flow.
- FR-009 Tenant-Specific Extended Columns (DB + code adaptation).
- FR-010 Conditional Address Display in PDF.

## 4. Non-Functional Requirements

- NFR-001 Performance: Product search and add operation p95 <= 300 ms (server-side target under normal load).
- NFR-002 Multi-tenancy Security: strict tenant data isolation.
- NFR-003 Availability: target service availability >= 99.0% monthly.
- NFR-004 Responsive UX: full workflow on desktop and mobile browsers.
- NFR-005 PDF Consistency: same data integrity across desktop/mobile generation.
- NFR-006 Auditability: quote create/update actions logged with actor and timestamp.

## 5. Business Rules

- BR-001 Final price uses valid offer only.
- BR-002 If valid offer is used, show "Offer applied" indicator in UI and PDF.
- BR-003 If stock = 0, product remains quotable and shows "Agotado" badge at top of product card.
- BR-004 Quantity greater than stock is allowed and must not show warnings.
- BR-005 Quote number format: `COT-YYYYMMDD-0001` (sequence per tenant per day).
- BR-006 PDF must include company name, logo, tagline, order number, date, product list, customer comment, optional email, phone, and conditional address.
- BR-007 For online-commerce companies, address is omitted from PDF.

## 6. External Interfaces

- Existing GPC Backend REST API (to be extended).
- Neon PostgreSQL.
- PDF generation library/service.
- WhatsApp deep link (`https://wa.me/<number>?text=<encoded_message>`).

## 7. Constraints and Assumptions

- Additional tenant columns are introduced through DB migrations and code updates, not runtime metadata UI in v1.
- Existing product schema is authoritative baseline.
- Contact destination (company number/name) is already bound in current web app context.

## 8. Acceptance Summary

SRS v1 is accepted when:
- FR and NFR documents are baselined.
- Traceability matrix links requirements to test intent.
- Stakeholder confirms the price, stock, PDF, and WhatsApp rules.
