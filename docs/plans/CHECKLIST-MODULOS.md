# Checklist de Módulos — cotigo v1

> Estado del scaffolding: estructura base creada. Lógica de negocio pendiente de Fase 1+.
> Referencia: especificacion-detallada-cotigo-v1.0.md / technical-spec-gpc-cotizador-v1.0.md

---

## MÓDULO 1: Catálogo de productos (FR-001, FR-002, FR-004, FR-005)

### Backend
- [ ] `ProductsReadService.listar()` — query con filtros q/categoriaId/subcategoriaId + paginación
- [ ] Enriquecimiento de `precioFinal` y `agotado` (precio.ts ya implementado)
- [ ] Endpoint `GET /api/productos/cotizador` funcional con BD real
- [ ] Endpoint `GET /api/categorias` (para filtros del frontend)
- [ ] Test unitario: `calcularPrecioFinal` con oferta válida / inválida / null
- [ ] Test unitario: `esAgotado` con stock 0 / null / positivo

### Frontend
- [ ] `useProductos` — conectar con API real (actualmente stub)
- [ ] `FiltroCategoria` — cargar categorías/subcategorías desde API
- [ ] `ProductPicker` — paginación y scroll infinito o botón "Ver más"
- [ ] `ProductCard` — estilos responsivos, imagen con fallback
- [ ] Test: productos agotados no pueden agregarse (CA-FA-01)

---

## MÓDULO 2: Cotización (FR-003, FR-006, FR-007, FR-008)

### Backend
- [ ] `QuotationService.crear()` — transacción completa:
  - [ ] Validar existencia de productos (FA-03)
  - [ ] Calcular precio_final por línea
  - [ ] Secuencia atómica `COT-YYYYMMDD-0001` (SELECT FOR UPDATE en cotizacion_secuencias)
  - [ ] INSERT cotizacion + cotizacion_items
  - [ ] AuditLogService.registrar('quote_created')
- [ ] `QuotationService.obtenerPorId()` — con validación de companyId
- [ ] Migración SQL `001_cotizaciones.sql` ejecutada en Neon
- [ ] Test unitario: `buildNumeroPedido` formato correcto
- [ ] Test unitario: `obtenerFechaLima` zona horaria America/Lima
- [ ] Test integración: secuencia no colisiona bajo concurrencia

### Frontend
- [ ] `useCotizacion` — estado local completo (agregarProducto, cambiarCantidad, eliminarLinea, setComentarioCliente, limpiar)
- [ ] `QuoteLineTable` — estilos, edición de cantidad funcional
- [ ] `QuoteSummary` — total reactivo, comentario con contador de caracteres
- [ ] `QuotationPage` — layout desktop/mobile (CSS grid o flex)
- [ ] Test: `useCotizacion` — consolidación de líneas duplicadas (FR-003)
- [ ] Test: cantidad superior a stock sin advertencia (FR-006)
- [ ] Test: comentario > 500 chars truncado (FA-06)

---

## MÓDULO 3: PDF (FR-009, FR-010, CF-02)

### Backend
- [ ] Seleccionar librería PDF (Puppeteer vs PDFKit — decidir en Fase 3)
- [ ] `QuotationPdfService.generar()` — renderizar con todos los campos CF-02:
  - [ ] Encabezado: empresa, logo, tagline, nro pedido, fecha
  - [ ] Cuerpo: tabla productos (código, nombre, marca, modelo, cantidad, precio final, subtotal)
  - [ ] Indicador "Oferta aplicada" por línea
  - [ ] Pie: comentario, email, teléfono, dirección condicional (FR-010)
- [ ] Endpoint `GET /api/cotizaciones/:id/pdf` → application/pdf
- [ ] AuditLogService.registrar('quote_pdf_exported')
- [ ] Test: PDF contiene campos obligatorios (CA-CF-02)
- [ ] Test: dirección aparece solo cuando !company_is_online (FR-010)
- [ ] Test rendimiento: PDF <= 5s con 100 líneas (NFR-001)

### Frontend
- [ ] `PdfPreviewAction` — descarga con feedback de progreso
- [ ] Test: flujo de descarga completo

---

## MÓDULO 4: WhatsApp (FR-011, CF-03)

### Backend
- [ ] `QuotationService.generarLinkWhatsApp()` — construir URL wa.me
- [ ] Endpoint `POST /api/cotizaciones/:id/share/whatsapp-link`
- [ ] AuditLogService.registrar('quote_whatsapp_link_generated')
- [ ] Test unitario: `buildWhatsAppLink` genera URL correcta
- [ ] Test: mensaje prellenado incluye numeroPedido y companyName (CA-CF-03)

### Frontend
- [ ] `WhatsappShareAction` — input teléfono + apertura en nueva pestaña
- [ ] Mensaje de instrucción de adjunto manual del PDF
- [ ] Test: enlace se abre en nueva pestaña con URL correcta

---

## MÓDULO 5: Validaciones y casos límite (spec §11, §12, §17.4)

- [ ] Confirmación bloqueada si producto ya no existe (FA-03)
- [ ] Producto con oferta nula usa precio base (FA-02)
- [ ] Producto con stock nulo tratado como agotado (§16)
- [ ] Producto con categoria/subcategoria NULL sigue siendo cotizable (§12)
- [ ] Texto largo en descripcion no rompe PDF legibilidad (§12)
- [ ] Cotización con 100 líneas: flujo completo funcional (NFR-001)
- [ ] Error handling: `PRODUCT_NOT_FOUND`, `QUOTE_NOT_FOUND`, `QUOTE_SEQUENCE_CONFLICT`

---

## MÓDULO 6: Auth y Multi-tenancy (NFR-003)

- [ ] Flujo de autenticación JWT completo (login, refresh, logout)
- [ ] Middleware `requireAuth` testeado
- [ ] Middleware `requireTenantContext` — companyId siempre desde token
- [ ] Aislamiento: empresa A no puede ver cotizaciones de empresa B
- [ ] Test seguridad: acceso cruzado entre instancias rechazado

---

## MÓDULO 7: Trazabilidad operativa (NFR-005)

- [ ] Tabla `audit_logs` o integración con logging service
- [ ] Eventos: quote_created, quote_updated, quote_pdf_exported, quote_whatsapp_link_generated
- [ ] Campos: companyId, quoteId, userId, correlationId, timestamp

---

## Pendientes Fase 2 (post-scaffolding)

1. Instalar dependencias: `npm install` en backend/ y frontend/
2. Crear archivo `.env` en backend/ desde `.env.example`
3. Ejecutar migración `001_cotizaciones.sql` en Neon
4. Implementar `ProductsReadService.listar()` con query real
5. Implementar `QuotationService.crear()` con transacción
6. Conectar frontend con API real (quitar stubs)
7. Agregar estilos CSS/Tailwind al frontend
8. Configurar auth JWT end-to-end
9. Tests unitarios de dominio (precio, numeración, whatsapp)
10. Decisión librería PDF (Puppeteer vs PDFKit)
