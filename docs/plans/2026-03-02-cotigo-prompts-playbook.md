## Fase 1: Setup de implementación

  Lee y usa como fuente única:
  docs/specifications/especificacion-detallada-cotigo-v1.0.md

  Objetivo: preparar estructura base del proyecto cotigo para iniciar desarrollo.
  Tareas:
  1) Detecta stack actual del repo.
  2) Propón estructura de carpetas backend/frontend alineada a la spec.
  3) Crea checklist de módulos a construir (catálogo, cotización, PDF, WhatsApp, validaciones).
  4) No implementes todavía lógica de negocio; solo scaffolding y contratos internos.
  Entrega:
  - árbol de carpetas final,
  - lista de archivos creados/modificados,
  - pendientes para fase 2.

  ## Fase 2: Módulo de catálogo y filtros

  Implementa catálogo de productos para cotización según spec.
  Fuente única:
  docs/specifications/especificacion-detallada-cotigo-v1.0.md

  Requisitos:
  - búsqueda por código/nombre,
  - filtros por categoría/subcategoría,
  - visualización de estado agotado.
  - stock=0 visible pero NO agregable.
  - stock nulo se trata como 0.

  Incluye:
  - endpoints/servicios necesarios,
  - vista de catálogo responsive,
  - pruebas unitarias/integración para filtros y reglas de agotado.
  Entrega evidencia de pruebas.

  ## Fase 3: Módulo de cotización

  Implementa flujo de armado de cotización según spec.
  Fuente única:
  docs/specifications/especificacion-detallada-cotigo-v1.0.md

  Requisitos:
  - agregar productos (solo stock>0),
  - consolidar línea repetida incrementando cantidad,
  - cantidad > 0,
  - precio_final según regla de oferta válida,
  - subtotal y total sin redondeo adicional,
  - comentario_cliente con máximo 500 caracteres.

  Incluye pruebas para:
  - oferta válida/inválida,
  - consolidación de líneas,
  - validaciones de cantidad/comentario.

  ## Fase 4: Confirmación y numeración

  Implementa confirmación de cotización y numeración.
  Fuente única:
  docs/specifications/especificacion-detallada-cotigo-v1.0.md

  Requisitos:
  - número COT-YYYYMMDD-0001,
  - zona horaria America/Lima,
  - correlativo diario por empresa/instancia,
  - bloqueo de confirmación si algún producto ya no existe.

  Incluye:
  - pruebas de formato y correlativo,
  - prueba de bloqueo por producto inexistente,
  - manejo de errores funcionales con mensajes claros.

  ## Fase 5: Generación PDF

  Implementa generación de PDF según contrato funcional de la spec.
  Fuente única:
  docs/specifications/especificacion-detallada-cotigo-v1.0.md

  Debe incluir:
  - empresa, logo, tagline, número, fecha,
  - lista de productos (código, nombre, marca, modelo, cantidad, precio_final, subtotal),
  - comentario, email opcional, celular,
  - dirección condicional por empresa.es_comercio_online,
  - legibilidad hasta 100 líneas.

  Incluye pruebas de contenido obligatorio y condición de dirección.

  ## Fase 6: Compartir por WhatsApp

  Implementa flujo de compartir por WhatsApp.
  Fuente única:
  docs/specifications/especificacion-detallada-cotigo-v1.0.md

  Requisitos:
  - generar enlace wa.me con mensaje prellenado,
  - mantener flujo de adjunto manual del PDF,
  - validar que solo cotizaciones válidas se comparten.

  Incluye pruebas de construcción de URL y casos inválidos.

  ## Fase 7: End-to-end y hardening

  Ejecuta validación integral de flujos críticos implementados.
  Fuente única:
  docs/specifications/especificacion-detallada-cotigo-v1.0.md

  Cubre E2E:
  1) catálogo -> agregar -> cotizar -> confirmar -> PDF -> WhatsApp
  2) agotado no agregable
  3) oferta válida/inválida
  4) bloqueo por producto inexistente
  5) dirección condicional en PDF

  Entrega:
  - resumen de pruebas ejecutadas,
  - fallos encontrados,
  - correcciones aplicadas.

  ## Fase 8: Cierre técnico de entrega

  Prepara cierre técnico de implementación contra especificación.
  Fuente única:
  docs/specifications/especificacion-detallada-cotigo-v1.0.md

  Entrega:
  1) matriz requisito -> evidencia (archivo/test/captura),
  2) lista de decisiones técnicas tomadas,
  3) deuda técnica pendiente,
  4) checklist final de cumplimiento de spec.
  No agregues features fuera de alcance.

  Si quieres, te los convierto en una versión “copiar y pegar” para Claude Code, otra para Cursor, y otra para ChatGPT.
