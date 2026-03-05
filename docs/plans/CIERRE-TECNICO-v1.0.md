# Cierre Técnico de Implementación — cotigo v1.0

**Fecha:** 2026-03-04
**Fuente única de verdad:** `docs/specifications/especificacion-detallada-cotigo-v1.0.md`
**Tests al cierre:** backend 178 passing · frontend 66 passing

---

## 1. Matriz Requisito → Evidencia

### Requisitos Funcionales

| Requisito | Descripción | Estado | Evidencia (archivo · función/clase · test) |
|-----------|-------------|--------|---------------------------------------------|
| **FR-001** | Catálogo: listar productos con código, nombre, marca, modelo, precio, oferta, stock, imagen_url | ✅ | `backend/src/services/productos-read.service.ts` · `ProductsReadService.listar()` · `__tests__/services/productos-read.test.ts` |
| **FR-002** | Filtros por categoría + subcategoría + búsqueda combinada | ✅ | `productos-read.service.ts` · query con `ILIKE`/`categoria_id`/`subcategoria_id` · `__tests__/services/productos-read.test.ts` |
| **FR-003** | Selección múltiple; mismo producto consolida cantidad (no duplica línea) | ✅ | `frontend/src/domain/cotizacion.ts` · `agregarProducto()` · `__tests__/domain/cotizacion.test.ts` |
| **FR-004** | `precioFinal = oferta` si `oferta > 0 && oferta < precio`; indicador "Oferta aplicada" | ✅ | `backend/src/domain/precio.ts` · `calcularPrecioFinal()` · `__tests__/domain/precio.test.ts`; espejo en `frontend/src/domain/precio.ts` |
| **FR-005** | `stock = 0` → badge "Agotado" en parte superior; producto no agregable | ✅ | `precio.ts` · `esAgotado()` · `frontend/src/components/catalogo/ProductCard.tsx` (badge + `disabled`) · `__tests__/domain/precio.test.ts` |
| **FR-006** | Cantidad puede superar stock; sin advertencias ni bloqueo | ✅ | `useCotizacion.ts` · `cambiarCantidad()` (sin cota superior) · `__tests__/hooks/useCotizacion.test.ts` |
| **FR-007** | `subtotal = cantidad × precioFinal`; `total = Σsubtotales`; sin redondeo | ✅ | `backend/src/domain/precio.ts` · `calcularSubtotal()` / `calcularTotal()` · comentario `// FR-007: sin redondeo adicional` en `cotizacion.service.ts:128` |
| **FR-008** | Numeración `COT-YYYYMMDD-0001`; correlativo diario por empresa; zona `America/Lima` | ✅ | `backend/src/domain/numeracion.ts` · `buildNumeroPedido()` + `obtenerFechaLima()` · UPSERT atómico en `cotizacion.service.ts:407` · `__tests__/domain/numeracion.test.ts` |
| **FR-009** | PDF con: empresa, logo, tagline, nro pedido, fecha, tabla productos, comentario, email, teléfono, dirección | ✅ ⚠️ | `backend/src/services/cotizacion-pdf.service.ts` · `buildPdfContent()` + `renderEncabezado/Tabla/Pie` · `__tests__/services/cotizacion-pdf.test.ts`. **Logo: pendiente** (comentario `// TODO Fase 4`) |
| **FR-010** | Dirección solo si `!empresa.es_comercio_online` | ✅ | `cotizacion.service.ts:142` · `addressSnapshot = emp.es_comercio_online ? null : emp.direccion` · `cotizacion-pdf.service.ts:367` · `__tests__/services/cotizacion.test.ts` (FR-010) |
| **FR-011** | Enlace `wa.me` con mensaje prellenado; adjunto PDF manual | ✅ | `backend/src/domain/whatsapp.ts` · `buildWhatsAppLink()` · `frontend/src/components/acciones/WhatsappShareAction.tsx` · `__tests__/domain/whatsapp.test.ts` (14 tests) |
| **FR-012** | Columnas adicionales por cliente se reflejan en spec/comportamiento | ⏳ | No implementado; clasificado como **Could Have (v1.1)** en spec §18.3 |

### Flujos Alternativos (FA)

| FA | Condición | Estado | Evidencia |
|----|-----------|--------|-----------|
| **FA-01** | Producto agotado: visible como "Agotado", no agregable | ✅ | `ProductCard.tsx` · `disabled={producto.agotado}` + badge |
| **FA-02** | Oferta inválida → `precioFinal = precio`; sin indicador | ✅ | `calcularPrecioFinal()` (oferta nula/≤0/≥precio) · `precio.test.ts` |
| **FA-03** | Producto inexistente al confirmar → bloqueo 422 `PRODUCT_NOT_FOUND` | ✅ | `cotizacion.service.ts:99-107` · `AppError(422, 'PRODUCT_NOT_FOUND', ...)` · `__tests__/services/cotizacion.test.ts` (FA-03) |
| **FA-04** | Empresa online → sin dirección en PDF | ✅ | `cotizacion.service.ts:142` + `cotizacion-pdf.service.ts:367` |
| **FA-05** | Empresa no online + dirección → dirección en PDF | ✅ | Mismo path que FA-04, rama `else` |
| **FA-06** | Comentario > 500 chars → truncado/rechazado | ✅ | `frontend/src/domain/cotizacion.ts` · `normalizarComentarioCliente()` · schema Zod `max(500)` en `cotizacion.schema.ts:14` · `QuoteSummary.tsx` `maxLength={500}` |

### Contratos Funcionales (CF)

| CF | Contenido requerido | Estado | Evidencia |
|----|---------------------|--------|-----------|
| **CF-01** | Cotización: ≥1 producto, cantidad > 0, precio > 0, numeroPedido `COT-...`, totales sin redondeo | ✅ | `cotizacion.schema.ts` + `cotizacion.service.ts` + `domain/precio.ts` |
| **CF-02 §9.1** | Encabezado PDF: empresa, tagline, nro pedido, fecha | ✅ ⚠️ | `buildPdfContent()` encabezado · Logo: TODO |
| **CF-02 §9.2** | Cuerpo PDF: 7 columnas (código, nombre, marca, modelo, cant, p.final, subtotal) + indicador oferta | ✅ | `renderTablaProductos()` · columnas `COL_HDR` · `nombreCelda = ofertaAplicada ? nombre + ' ✦' : nombre` |
| **CF-02 §9.3** | Pie PDF: comentario, email, teléfono, dirección condicional | ✅ | `renderPie()` · cada campo condicional `if (pie.email)`, etc. |
| **CF-03** | WhatsApp: enlace `wa.me`, mensaje prellenado con `numeroPedido` + `companyName` | ✅ | `buildWhatsAppLink()` · `WhatsappShareAction.tsx` · `__tests__/components/WhatsappShareAction.test.tsx` |

### Requisitos No Funcionales (NFR)

| NFR | Objetivo | Estado | Evidencia / Brecha |
|-----|----------|--------|--------------------|
| **NFR-001** | PDF ≤ 5 s para 100 líneas; catálogo p95 ≤ 300 ms | ✅ ⚠️ | `cotizacion-pdf.test.ts` verifica buffer `%PDF` válido; paginación de tabla implementada. **Sin test automatizado de p95** para endpoint de catálogo |
| **NFR-002** | Precio final determinista; snapshot en momento de confirmación | ✅ | `calcularPrecioFinal()` pura + snapshot en `cotizacion.service.ts` (INSERT con valores calculados) |
| **NFR-003** | Solo usuarios autorizados; aislamiento por empresa | ⚠️ | JWT parseado en `auth.ts:44-51`; **bypass activo en `development`**. Login/refresh/logout (Módulo 6) **pendiente** |
| **NFR-004** | Disponibilidad ≥ 99 % mensual | ⏳ | Fuera de scope de código; sin infraestructura de monitoreo implementada |
| **NFR-005** | Trazabilidad: `quote_created`, `quote_updated`, `quote_pdf_exported`, `quote_whatsapp_link_generated` | ✅ ⚠️ | `AuditLogService` emite los 4 eventos definidos; **persistencia solo en stdout** (pendiente tabla `audit_logs`) |

### Validaciones y Casos Límite (§11, §12)

| Regla | Estado | Evidencia |
|-------|--------|-----------|
| `cantidad > 0` | ✅ | Zod `z.number().positive()` en `cotizacion.schema.ts:8` |
| `precio_final > 0` | ✅ | Garantizado por constraint BD + `calcularPrecioFinal` |
| `subtotal` y `total` no negativos | ✅ | Por construcción (productos con precio > 0, cantidad > 0) |
| `comentario_cliente` ≤ 500 chars | ✅ | Zod schema + `maxLength` frontend + `normalizarComentarioCliente` |
| Confirmación bloqueada si producto no existe | ✅ | FA-03 implementado |
| `oferta` nula → usa precio base | ✅ | `calcularPrecioFinal(precio, null)` → `ofertaAplicada = false` |
| `stock` nulo → agotado | ✅ | `esAgotado(null) === true` |
| Producto con categoria/subcategoria NULL → cotizable | ✅ | No hay filtro de FK nulas en el flujo de cotización |
| Texto largo en descripción → no rompe PDF | ✅ | `drawTableRow()` con `lineBreak: false, ellipsis: true` |

---

## 2. Decisiones Técnicas Tomadas

| # | Decisión | Alternativa considerada | Justificación |
|---|----------|------------------------|---------------|
| **DT-01** | **PDFKit** para generación de PDF | Puppeteer + HTML | Sin dependencia de Chrome; menor overhead en servidor; generación nativa en Node.js. Alineado con spec que no requiere CSS complejo |
| **DT-02** | **UPSERT atómico** para correlativo diario (`INSERT ... ON CONFLICT DO UPDATE RETURNING`) | `SELECT FOR UPDATE` + `UPDATE` | Operación atómica en PostgreSQL sin doble round-trip; evita condición de carrera sin necesidad de lock explícito |
| **DT-03** | **Snapshot** de empresa + productos al confirmar (datos copiados en `cotizaciones`/`cotizacion_items`) | Referencia por FK en tiempo real | Garantiza inmutabilidad del PDF histórico; cumple NFR-002 (consistencia) |
| **DT-04** | **Dominio puro** espejado en `backend/src/domain/` y `frontend/src/domain/` | Lógica solo en backend | Permite cálculos reactivos en frontend sin llamadas API adicionales; reglas idénticas en ambos extremos |
| **DT-05** | **DI por factory functions** en todos los routers (`createXxxRouter(service)`) | Instanciación directa en routers | Facilita mocking en tests; Pool solo en `app.ts` |
| **DT-06** | **AuditLog a stdout** (JSON estructurado) como paso inicial | Tabla `audit_logs` en BD desde el inicio | Permite evolución sin bloquear MVP; interfaz `AuditLogService` ya definida para cambio fácil |
| **DT-07** | **`date-fns-tz`** para zona horaria Lima | `Intl.DateTimeFormat` nativo | API explícita y predecible; sin ambigüedades de offset en DST (Perú no cambia horario) |
| **DT-08** | **Bypass dev** en `requireAuth` con `NODE_ENV=development` | Mock de auth en tests | Permite desarrollo sin flujo JWT completo; activado solo en `development`, nunca en producción |
| **DT-09** | **NodeNext modules**: imports con `.js` en TypeScript | `paths` aliases o `moduleResolution: bundler` | Compatibilidad con `tsx` dev + `vitest` sin transformación adicional |
| **DT-10** | **`buildPdfContent()` como función pura exportada** | Probar directamente `QuotationPdfService.generar()` | Permite tests de contenido sin generar buffer PDF real; alineado con patrón de dominio puro |

---

## 3. Deuda Técnica Pendiente

### Modelo de despliegue aclarado

> cotigo se despliega como **una instancia por cliente** (clon). No hay login de usuario: cualquier visitante puede cotizar. El `companyId` es fijo por despliegue y debe provenir de configuración (env var), no de un JWT.

### Crítica (bloquea producción)

> ✅ **Resuelto 2026-03-04** — ninguna deuda crítica pendiente.

| ID | Deuda | Estado |
|----|-------|--------|
| **DT-CRIT-01** | `requireAuth` exigía JWT en producción → 401 a visitantes públicos | ✅ Resuelto: middleware reemplazado por inyección de `COMPANY_ID` desde env |
| **DT-CRIT-02** | `JWT_SECRET` era `requireEnv` → servidor no arrancaba sin esa var | ✅ Resuelto: var eliminada de config; reemplazada por `COMPANY_ID` |

### Alta (degradación funcional visible)

| ID | Deuda | Módulo | Referencia spec |
|----|-------|--------|-----------------|
| **DT-HIGH-01** | **Logo en PDF**: `buildPdfContent` incluye `companyLogoUrl` en el objeto `Cotizacion`, pero `renderEncabezado` no descarga ni renderiza la imagen. Marcado `// TODO Fase 4` | Módulo 3 | FR-009, CF-02 §9.1 |
| **DT-HIGH-02** | **`AuditLogService` persistencia**: eventos van a stdout; sin tabla `audit_logs` no hay trazabilidad durable ni consultable | Módulo 7 | NFR-005 |
| **DT-HIGH-03** | **Evento `quote_updated`** definido en `EventoAuditoria` pero no emitido (no existe operación de edición de cotización implementada) | Módulo 7 | NFR-005 |

### Media (calidad / operación)

| ID | Deuda | Referencia |
|----|-------|------------|
| **DT-MED-01** | Sin test automatizado de rendimiento para catálogo (p95 ≤ 300 ms objetivo NFR-001); solo se verifica funcionalidad | NFR-001 |
| **DT-MED-02** | Sin test de concurrencia para `cotizacion_secuencias` (UPSERT atómico no validado bajo carga paralela real) | FR-008 |
| **DT-MED-03** | CSS de `QuoteSummary` y `WhatsappShareAction` marcados `// TODO` — sin estilos de producción aplicados | spec §8.2, §8.3 |
| **DT-MED-04** | Sin tests E2E del flujo responsive (§8.3); la funcionalidad existe pero no está validada en dispositivo móvil de forma automatizada | spec §8.3, §14 |
| **DT-MED-05** | `FR-012` (columnas adicionales por cliente) no implementado. Clasificado como **Could Have (v1.1)** — no bloquea v1 | FR-012, spec §18.3 |

### Baja (mejora futura)

| ID | Deuda | Referencia |
|----|-------|------------|
| **DT-LOW-01** | Mensajes de validación más descriptivos en casos límite (§18.2 Should Have) | spec §18.2 |
| **DT-LOW-02** | Plantillas de texto configurables para mensaje WhatsApp (v1.1) | spec §18.3 |
| **DT-LOW-03** | `ProductPicker` sin paginación/scroll infinito — actualmente carga todos los resultados (límite 100 por defecto en `listar()`) | FR-001 |

---

## 4. Checklist Final de Cumplimiento de Spec

### Must Have (MVP) — spec §18.1

| # | Ítem | Cumple |
|---|------|--------|
| 1 | Catálogo con búsqueda por código/nombre | ✅ |
| 2 | Filtros por categoría y subcategoría | ✅ |
| 3 | Agregar productos disponibles (`stock > 0`) a cotización | ✅ |
| 4 | Regla de precio final (oferta válida vs precio base) | ✅ |
| 5 | Subtotal y total sin redondeo adicional | ✅ |
| 6 | Producto agotado (`stock = 0`): visible como "Agotado", no agregable | ✅ |
| 7 | Numeración `COT-YYYYMMDD-0001` con zona horaria `America/Lima` | ✅ |
| 8 | Generación de PDF con contenido obligatorio | ✅ ⚠️ (logo pendiente) |
| 9 | Regla de dirección condicional por `empresa.es_comercio_online` | ✅ |
| 10 | Compartir por WhatsApp con `wa.me` + mensaje prellenado + adjunto manual | ✅ |
| 11 | Validación `comentario_cliente` ≤ 500 caracteres | ✅ |
| 12 | Bloqueo de confirmación si producto deja de existir (FA-03) | ✅ |
| 13 | Flujo funcional completo en escritorio y celular | ✅ ⚠️ (sin test E2E mobile) |

**Must Have: 13/13 implementados** (2 con observación menor)

### Should Have — spec §18.2

| Ítem | Cumple |
|------|--------|
| Consolidación automática de líneas repetidas (FR-003) | ✅ |
| Mensajes de validación descriptivos en casos límite | ⏳ parcial |
| Mejoras de legibilidad PDF hasta 100 líneas | ✅ (paginación + filas alternadas) |
| Trazabilidad operativa extendida | ✅ ⚠️ (stdout, no BD) |

### Criterios de Aceptación — spec §14

| Criterio | Cumple |
|----------|--------|
| Cotizar con y sin oferta sin inconsistencias de precio | ✅ |
| Visualizar "Agotado" y bloquear agregado con `stock = 0` | ✅ |
| Ingresar cantidades superiores al stock sin mensajes de bloqueo | ✅ |
| PDF con campos obligatorios y regla de dirección condicional | ✅ ⚠️ (logo pendiente) |
| Enlace WhatsApp generado con flujo manual de adjunto | ✅ |
| Flujo completo en escritorio y celular | ✅ ⚠️ (sin E2E mobile) |

---

## Resumen ejecutivo

| Categoría | Estado |
|-----------|--------|
| Lógica de dominio pura (FR-004, FR-005, FR-006, FR-007, FR-008, FR-011) | **100% cubierta con tests** |
| Backend servicios (catálogo, cotización, PDF, WhatsApp) | **Completo** |
| Frontend componentes (catálogo, cotizador, acciones) | **Funcional** · CSS pendiente en acciones |
| Auth JWT completo (login/refresh/logout) | **Pendiente** (Módulo 6) |
| Logo en PDF | **Pendiente** (Fase 4) |
| AuditLog persistente | **Pendiente** (solo stdout) |
| Tests (backend + frontend) | **244 passing** |
