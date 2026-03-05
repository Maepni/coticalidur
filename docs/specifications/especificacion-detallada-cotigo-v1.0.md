# Especificación Detallada del Sistema: cotigo

**Estado:** Draft
**Versión:** 1.0
**Fecha:** 2026-03-02
**Idioma:** Español

## 1. Propósito

Definir de forma detallada el comportamiento funcional y no funcional de **cotigo**, un sistema de cotización independiente que consume la base de datos de productos mantenida por **GPC**.

Este documento omite instrucciones de implementación y se centra en:
- comportamiento esperado,
- reglas de negocio,
- contratos de datos,
- criterios de aceptación.

## 2. Contexto del producto

- **GPC**: sistema de gestión de productos (alta/edición/categorización).
- **cotigo**: sistema separado que reutiliza esos datos para construir cotizaciones.
- **Relación**: GPC alimenta la base; cotigo consulta y transforma esos datos en cotizaciones.

## 3. Alcance (v1)

Incluye:
- Visualización y filtrado de productos.
- Selección de productos para cotización.
- Edición de cantidades.
- Cálculo de precios y totales según reglas.
- Generación de PDF de cotización.
- Compartir por WhatsApp mediante enlace prellenado (`wa.me`) con adjunto manual del PDF.
- Uso en escritorio y celular.

No incluye:
- Envío automático por WhatsApp Business API.
- Parametrización no-code de columnas dinámicas en tiempo real.
- Funcionalidades de gestión de productos (eso permanece en GPC).

## 4. Modelo de datos de referencia (fuente GPC)

### 4.1 Tabla `categorias`
Campos:
- `id` (PK, serial)
- `nombre` (varchar(50), único, obligatorio)
- `es_ninguna` (boolean, default false)
- `fecha_creacion` (timestamp, default current_timestamp)

### 4.2 Tabla `subcategorias`
Campos:
- `id` (PK, serial)
- `categoria_id` (FK -> categorias.id, on delete cascade)
- `nombre` (varchar(50), obligatorio)
- `es_ninguna` (boolean, default false)
- `fecha_creacion` (timestamp)

Restricción:
- Unicidad compuesta (`categoria_id`, `nombre`).

### 4.3 Tabla `productos`
Campos:
- `id` (PK, serial)
- `codigo` (varchar(50), único, obligatorio)
- `nombre` (varchar(200), obligatorio)
- `categoria_id` (FK -> categorias.id, on delete set null)
- `subcategoria_id` (FK -> subcategorias.id, on delete set null)
- `precio` (decimal(10,2), obligatorio)
- `oferta` (decimal(10,2), nullable)
- `stock` (integer, nullable)
- `marca` (varchar(100), nullable)
- `modelo` (varchar(100), nullable)
- `imagen_url` (varchar(500), obligatorio)
- `cloudinary_public_id` (varchar(500), nullable)
- `descripcion` (text, nullable)
- `fecha_creacion` (timestamp)
- `fecha_actualizacion` (timestamp)

Restricciones:
- `precio > 0`
- `oferta IS NULL OR oferta > 0`
- `oferta IS NULL OR oferta < precio`
- `stock IS NULL OR stock >= 0`

## 5. Actores

- **Operador de cotización**: arma, revisa y comparte cotizaciones.
- **Administrador comercial**: usa cotigo para procesos comerciales y validación de propuestas.

## 6. Flujo funcional principal

1. El usuario ingresa a cotigo.
2. El sistema muestra catálogo con filtros por categoría/subcategoría y búsqueda por código/nombre.
3. El usuario agrega uno o más productos a la cotización.
4. El usuario ajusta cantidades.
5. El sistema calcula subtotales y total según reglas de precio final.
6. El usuario genera PDF.
7. El usuario comparte por WhatsApp usando enlace prellenado y adjunta el PDF manualmente.

## 7. Requisitos funcionales detallados

### FR-001 Catálogo para cotización
- El sistema debe listar productos disponibles en la base de datos de referencia.
- Debe mostrar como mínimo: `codigo`, `nombre`, `marca`, `modelo`, `precio`, `oferta`, `stock`, `imagen_url`.
- Debe permitir búsqueda por texto en `codigo` y `nombre`.

### FR-002 Filtros por clasificación
- El sistema debe permitir filtrar por `categoria_id`.
- Debe permitir filtrar por `subcategoria_id`.
- Debe soportar combinación de filtros y búsqueda en la misma consulta.

### FR-003 Selección de productos
- El usuario debe poder agregar múltiples productos a la cotización.
- El mismo producto no debe duplicarse como línea independiente por defecto; debe consolidarse incrementando cantidad (regla configurable futura).

### FR-004 Regla de precio final
- Si `oferta > 0` y `oferta < precio`, entonces `precio_final = oferta`.
- En cualquier otro caso, `precio_final = precio`.
- Cuando aplica oferta válida, debe mostrarse indicador `Oferta aplicada`.

### FR-005 Regla de stock visible
- Si `stock = 0`, el producto no debe ser seleccionable para cotización.
- Si `stock = 0`, el producto debe mostrar estado `Agotado` en la parte superior del cuadro de producto.

### FR-006 Cantidades
- El sistema debe permitir cantidades mayores al stock disponible.
- El sistema no debe mostrar advertencias por exceder stock.
- El PDF no debe incluir advertencias por exceder stock.

### FR-007 Totales
- Por cada línea: `subtotal = cantidad * precio_final`.
- Total de cotización: suma de subtotales.
- No debe aplicarse redondeo adicional en el cotizador.

### FR-008 Numeración de pedido
- Cada cotización debe tener número `COT-YYYYMMDD-0001`.
- El correlativo es diario y por empresa/instancia.
- `YYYYMMDD` debe calcularse con la zona horaria oficial `America/Lima`.

### FR-009 PDF de cotización
El PDF debe incluir:
- Nombre de la empresa.
- Logo.
- Tagline.
- Nro de pedido.
- Fecha.
- Lista de productos cotizados.
- Comentario del cliente.
- Email (si existe).
- Número de celular.
- Dirección solo cuando aplique.

### FR-010 Dirección condicional
- Si `empresa.es_comercio_online = true`, no debe mostrarse dirección.
- Si no es comercio online y hay dirección registrada, sí debe mostrarse.

### FR-011 Compartir por WhatsApp
- El sistema debe abrir enlace `wa.me` con mensaje prellenado.
- El adjunto del PDF será manual por parte del usuario.

### FR-012 Adaptación por cliente
- Al agregar nuevas columnas en Neon para un cliente, cotigo debe reflejarlas en su especificación y comportamiento esperado de cotización para esa instancia.
- La adaptación de campos no debe alterar el comportamiento funcional base definido en este documento.

## 8. Especificación de interfaz funcional (sin implementación)

## 8.1 Vista catálogo
Elementos mínimos:
- Campo búsqueda.
- Selector de categoría.
- Selector de subcategoría.
- Tarjetas o filas de producto con:
  - imagen,
  - nombre,
  - código,
  - precio final,
  - indicador de oferta cuando aplique,
  - estado `Agotado` cuando `stock = 0`.

## 8.2 Vista cotización
Elementos mínimos:
- Lista de líneas seleccionadas.
- Editor de cantidad por línea.
- Subtotal por línea.
- Total general.
- Campo comentario del cliente.
- Acciones: generar PDF, compartir WhatsApp.

## 8.3 Responsive
- En escritorio: catálogo y resumen deben permitir operación continua sin pérdida de información crítica.
- En celular: todas las acciones críticas deben permanecer disponibles (filtrar, agregar, editar cantidad, generar PDF, compartir).

## 9. Contrato funcional del PDF

## 9.1 Encabezado
- Empresa, logo, tagline, nro pedido, fecha.

## 9.2 Cuerpo
- Tabla/lista de productos con: código, nombre, marca, modelo, cantidad, precio final, subtotal.
- Indicador `Oferta aplicada` en líneas que usen oferta válida.
- Estado `Agotado` en catálogo para productos con stock 0.

## 9.3 Pie
- Comentario del cliente.
- Email (opcional).
- Teléfono.
- Dirección según regla condicional.

## 10. Requisitos no funcionales

### NFR-001 Rendimiento
- Consulta de productos para cotización: objetivo p95 <= 300 ms.
- Recalculado de totales ante cambio de cantidad: respuesta percibida inmediata para usuario.
- Generación PDF: objetivo <= 5 segundos para cotizaciones estándar (hasta 100 líneas de productos).

### NFR-002 Consistencia de datos
- Los datos de producto mostrados en cotigo deben corresponder a la fuente en BD al momento de la consulta.
- El cálculo de precio final debe ser determinista según reglas FR-004.

### NFR-003 Seguridad funcional
- Solo usuarios autorizados pueden crear y compartir cotizaciones.
- Debe evitarse exposición de datos de otras instancias/empresas.

### NFR-004 Disponibilidad
- El sistema debe estar disponible para operación comercial diaria (objetivo >= 99.0% mensual).

### NFR-005 Trazabilidad operativa
- Se deben registrar eventos funcionales de cotización: creación, edición, exportación PDF, intento de compartir.

## 11. Reglas de validación

- `cantidad` debe ser mayor que 0.
- `precio_final` debe ser mayor que 0.
- `subtotal` no puede ser negativo.
- `total` no puede ser negativo.
- `comentario_cliente` debe permitir hasta 500 caracteres.
- Si un producto no existe al momento de confirmar cotización, debe impedirse su confirmación hasta resolver la inconsistencia.

## 12. Casos límite

- Producto con `oferta` nula: usar `precio`.
- Producto con `stock` nulo: tratar como `stock = 0`.
- Producto con categoría/subcategoría eliminada (por FK set null): el sistema debe seguir mostrando producto como cotizable.
- Productos con texto largo en `descripcion`: no deben romper legibilidad del PDF.

## 13. Trazabilidad requisito-regla

- FR-004 <-> Regla de oferta válida en BD (`check_oferta_menor_precio`, `check_oferta_positiva`).
- FR-005/FR-006 <-> Regla funcional de cotización con stock 0 y cantidad libre.
- FR-009/FR-010 <-> Contrato de salida PDF.
- FR-011 <-> Contrato de integración funcional con WhatsApp (`wa.me`).

## 14. Criterios de aceptación del sistema

- El usuario puede cotizar productos con y sin oferta sin inconsistencias de precio.
- El usuario visualiza productos agotados (`stock = 0`) con indicador `Agotado` y no puede agregarlos.
- El usuario puede ingresar cantidades superiores al stock sin mensajes de bloqueo o advertencia.
- El PDF contiene todos los campos obligatorios y respeta la regla de dirección condicional.
- El enlace de WhatsApp se genera y permite compartir cotización con flujo manual de adjunto.
- El flujo completo funciona en escritorio y en celular.

## 15. Referencia del esquema proporcionado

La presente especificación se basa en el esquema SQL informado por el usuario para Neon:
- creación de `categorias`, `subcategorias`, `productos`,
- constraints de precio/oferta/stock,
- trigger de `fecha_actualizacion`,
- función `get_next_codigo()`,
- datos semilla de prueba.

## 16. Ambigüedades resueltas

- **Definición de cotización estándar para NFR de PDF**: hasta 100 líneas de productos.
- **Zona horaria oficial**: `America/Lima` (Lima, Perú) para numeración `COT-YYYYMMDD-0001`.
- **Redondeo de montos**: no se aplica redondeo adicional en el cotizador.
- **Comercio online**: se determina por `empresa.es_comercio_online` (booleano).
- **Límite de comentario del cliente**: 500 caracteres.
- **Producto inexistente al confirmar**: bloquear confirmación hasta retirar o reemplazar.
- **Stock nulo**: se interpreta como `0`.
- **Stock por defecto**: `0`.
- **Regla de agotado**: si `stock = 0`, el producto aparece como `Agotado` y no se puede agregar al cotizador.
- **Tipos de columnas adicionales por cliente permitidas en v1**: texto, número, booleano y fecha.

## 17. Diseño funcional de punta a punta (sin implementación)

### 17.1 Flujo principal FP-01: Crear cotización completa

**Objetivo**: generar una cotización válida desde catálogo hasta documento compartible.

**Secuencia funcional**:
1. Usuario accede a cotigo.
2. Sistema muestra catálogo con búsqueda y filtros.
3. Usuario aplica filtros y/o búsqueda.
4. Usuario agrega productos disponibles (stock > 0) a la cotización.
5. Sistema calcula `precio_final`, `subtotal` y `total`.
6. Usuario ingresa `comentario_cliente` (opcional).
7. Usuario confirma cotización.
8. Sistema asigna número `COT-YYYYMMDD-0001` (America/Lima).
9. Usuario genera PDF.
10. Usuario comparte mediante enlace WhatsApp.

**Resultado esperado**:
- Cotización registrada con número válido.
- PDF generado con contenido obligatorio.
- Flujo de compartición disponible por `wa.me`.

### 17.2 Flujos alternos

#### FA-01 Producto agotado en catálogo
- Condición: `stock = 0`.
- Comportamiento: el producto se muestra como `Agotado` y no puede agregarse.
- Resultado: usuario continúa cotizando con otros productos.

#### FA-02 Oferta inválida
- Condición: `oferta` nula, `oferta <= 0` o `oferta >= precio`.
- Comportamiento: `precio_final = precio`.
- Resultado: línea válida sin indicador de oferta aplicada.

#### FA-03 Producto inexistente al confirmar
- Condición: producto fue eliminado/indisponible entre selección y confirmación.
- Comportamiento: se bloquea confirmación y se solicita retirar/reemplazar la línea.
- Resultado: no se emite cotización hasta corregir inconsistencia.

#### FA-04 Empresa online
- Condición: `empresa.es_comercio_online = true`.
- Comportamiento: la dirección no se incluye en PDF.
- Resultado: PDF válido sin dirección.

#### FA-05 Empresa no online con dirección
- Condición: `empresa.es_comercio_online = false` y dirección disponible.
- Comportamiento: dirección se incluye en PDF.
- Resultado: PDF válido con dirección.

#### FA-06 Comentario excede límite
- Condición: `comentario_cliente` > 500 caracteres.
- Comportamiento: se rechaza contenido hasta cumplir límite.
- Resultado: usuario corrige y continúa.

### 17.3 Contratos funcionales

#### CF-01 Contrato funcional de cotización

**Entradas mínimas**:
- Al menos 1 producto agregable (`stock > 0`).
- Cantidad por línea > 0.
- Datos de producto válidos (`precio` válido, `codigo`, `nombre`).

**Transformaciones funcionales**:
- Evaluación de oferta válida.
- Cálculo de `precio_final`, `subtotal`, `total`.
- Asignación de número de cotización por fecha local (`America/Lima`).

**Salidas esperadas**:
- Cotización identificable por `COT-YYYYMMDD-0001`.
- Totales consistentes sin redondeo adicional.
- Estado listo para exportar a PDF.

#### CF-02 Contrato funcional de PDF

**Contenido obligatorio**:
- Empresa, logo, tagline.
- Número de pedido y fecha.
- Lista de productos: código, nombre, marca, modelo, cantidad, precio final, subtotal.
- Comentario del cliente.
- Email (si existe).
- Número de celular.
- Dirección condicional por `empresa.es_comercio_online`.

**Reglas de forma**:
- Debe reflejar exactamente los datos confirmados de cotización.
- Debe conservar indicador de oferta aplicada cuando corresponda.
- Debe ser legible con hasta 100 líneas de productos.

#### CF-03 Contrato funcional de WhatsApp

**Entrada**:
- Cotización válida con número asignado.

**Comportamiento**:
- Sistema genera enlace `wa.me` con mensaje prellenado.
- Usuario adjunta manualmente el PDF.

**Salida esperada**:
- Apertura de canal WhatsApp con mensaje base de cotización.

### 17.4 Reglas de validación consolidadas

- Línea de cotización requiere `cantidad > 0`.
- Producto agotado (`stock = 0`) no es agregable.
- Si `stock` es nulo, se interpreta como `0`.
- `precio_final` siempre > 0.
- `subtotal` y `total` no negativos.
- No aplicar redondeo adicional en cálculo de montos.
- `comentario_cliente` máximo 500 caracteres.
- Confirmación bloqueada si algún producto ya no existe.

### 17.5 Casos límite funcionales

- Cotización con productos sin oferta: se usa precio base en todas las líneas.
- Cotización mixta (líneas con oferta válida y sin oferta): cálculo por línea independiente.
- Producto con texto largo en descripción: no debe romper legibilidad del PDF.
- Cotización de hasta 100 líneas: mantiene contrato funcional y tiempo objetivo de PDF.
- Cambio de filtros sin resultados: usuario puede limpiar filtros y continuar.

### 17.6 Criterios de aceptación por flujo

#### CA-FP-01 Crear cotización completa
- Se puede completar flujo desde catálogo hasta PDF sin bloqueos no justificados.
- Número de cotización cumple formato y fecha local Lima.
- Total coincide con suma de subtotales.

#### CA-FA-01 Producto agotado
- Producto agotado siempre visible como `Agotado`.
- Acción de agregar deshabilitada o rechazada.

#### CA-FA-02 Oferta inválida
- Sistema nunca aplica oferta inválida al precio final.
- Indicador de oferta solo aparece en líneas con oferta válida.

#### CA-FA-03 Producto inexistente al confirmar
- Confirmación se bloquea.
- Se informa necesidad de retirar/reemplazar producto.

#### CA-CF-02 PDF
- PDF contiene todos los campos obligatorios.
- Dirección aparece solo cuando corresponde.
- Datos del PDF coinciden con la cotización confirmada.

#### CA-CF-03 WhatsApp
- Enlace `wa.me` se genera correctamente.
- Mensaje prellenado incluye referencia de cotización.
- Flujo mantiene adjunto manual del PDF.

## 18. Priorización MoSCoW (alcance funcional)

### 18.1 Must Have (MVP)
- Catálogo de productos con búsqueda por código/nombre.
- Filtros por categoría y subcategoría.
- Agregado de productos disponibles (`stock > 0`) a cotización.
- Regla de precio final (oferta válida vs precio base).
- Cálculo de subtotal y total sin redondeo adicional.
- Restricción de productos agotados (`stock = 0` visible como `Agotado` y no agregable).
- Numeración `COT-YYYYMMDD-0001` con zona horaria `America/Lima`.
- Generación de PDF con contenido obligatorio.
- Regla de dirección condicional por `empresa.es_comercio_online`.
- Compartir por WhatsApp mediante `wa.me` con mensaje prellenado y adjunto manual.
- Validación de `comentario_cliente` (máximo 500 caracteres).
- Bloqueo de confirmación si un producto deja de existir antes de confirmar.
- Flujo funcional completo en escritorio y celular.

### 18.2 Should Have (v1)
- Consolidación automática de líneas repetidas del mismo producto al volver a agregarlo.
- Mensajes de validación más descriptivos en casos límite (sin cambiar reglas de negocio).
- Mejoras de legibilidad del PDF para cotizaciones cercanas al límite de 100 líneas.
- Trazabilidad operativa extendida de eventos de usuario sobre cotización.

### 18.3 Could Have (v1.1)
- Plantillas de texto configurables para mensaje de WhatsApp.
- Variantes de formato visual de PDF por identidad comercial.
- Reglas adicionales de presentación para columnas opcionales por cliente.
- Exportación de resumen funcional de cotización en formato tabular adicional.

### 18.4 Won't Have (fuera de v1)
- Envío automático por WhatsApp Business API.
- Configuración no-code en tiempo real de columnas dinámicas.
- Gestión de productos dentro de cotigo (alta/edición/categorización).

### 18.5 Riesgos funcionales por recorte
- Si se omite consolidación de líneas repetidas, aumenta riesgo de errores operativos por duplicidad visual.
- Si se difieren mejoras de legibilidad de PDF, cotizaciones extensas pueden tener menor claridad para cliente final.
- Si se difieren reglas avanzadas de columnas opcionales, la adaptación por cliente requerirá mayor disciplina documental.
