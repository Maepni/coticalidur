# cotigo Master Project Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Entregar cotigo como sistema funcional de cotización, validado por stakeholders, con alcance y reglas de negocio aprobadas.

**Architecture:** El proyecto se ejecuta por fases con gates formales de aprobación, priorizando claridad funcional, trazabilidad y control de cambios. Cada fase tiene criterios de entrada/salida y entregables verificables antes de avanzar.

**Tech Stack:** N/A en este plan maestro (documento de gestión y ejecución no técnica).

---

## Enfoque General de Ejecución

- Modelo de ejecución por fases con gates.
- Ninguna fase avanza sin aprobación explícita del gate anterior.
- Todo cambio en alcance debe registrarse como decisión formal.
- Toda validación debe quedar en evidencia documental.

---

## Fase 1: Alineación y Baseline del Alcance

**Objetivo de fase:** Confirmar visión, alcance, límites y criterios de éxito del proyecto.

**Entregables:**
- Baseline de alcance aprobado.
- Documento de visión y objetivos de negocio.
- Lista de fuera de alcance validada.
- Registro de supuestos y restricciones.

**Criterios de entrada:**
- Existe especificación fuente vigente.
- Stakeholders clave identificados.

**Criterios de salida (Gate 1):**
- Visión aprobada por sponsor de negocio.
- Alcance/fuera de alcance firmados.
- Ambigüedades críticas de negocio resueltas o registradas.

**Responsables sugeridos (perfil):**
- Product Owner / Dueño de producto.
- Analista de Requisitos.
- Sponsor de Negocio.

**Checklist de aprobación stakeholder:**
- [ ] La visión del producto está clara y compartida.
- [ ] El alcance v1 está definido sin contradicciones.
- [ ] Los límites del proyecto están explícitos.
- [ ] Los objetivos de éxito son medibles.

---

## Fase 2: Consolidación de Requisitos Verificables

**Objetivo de fase:** Cerrar FR/NFR, reglas de negocio y criterios de aceptación sin ambigüedad.

**Entregables:**
- Catálogo final de FR con criterios de aceptación.
- Catálogo final de NFR medibles.
- Reglas de negocio consolidadas.
- Registro de ambigüedades resueltas.

**Criterios de entrada:**
- Gate 1 aprobado.
- Documento de especificación actualizado.

**Criterios de salida (Gate 2):**
- 100% de FR y NFR etiquetados como verificables.
- Reglas de negocio sin conflictos internos.
- Stakeholders funcionales validan entendimiento común.

**Responsables sugeridos (perfil):**
- Analista de Requisitos.
- Product Owner.
- Representante Comercial/Operativo.

**Checklist de aprobación stakeholder:**
- [ ] Cada requisito tiene criterio de aceptación.
- [ ] Cada NFR tiene una métrica o umbral.
- [ ] No hay reglas de negocio contradictorias.
- [ ] No quedan ambigüedades críticas abiertas.

---

## Fase 3: Diseño Funcional End-to-End

**Objetivo de fase:** Definir comportamiento completo del sistema de punta a punta, incluyendo flujos alternos.

**Entregables:**
- Diseño funcional detallado de flujos principales y alternos.
- Contratos funcionales de cotización, PDF y WhatsApp.
- Reglas de validación y casos límite consolidados.
- Criterios de aceptación por flujo.

**Criterios de entrada:**
- Gate 2 aprobado.

**Criterios de salida (Gate 3):**
- Todos los flujos críticos tienen criterio de aceptación.
- Flujos alternos relevantes documentados y validados.
- Contratos funcionales aprobados por negocio.

**Responsables sugeridos (perfil):**
- Analista de Requisitos.
- Diseñador de Producto/UX funcional.
- Product Owner.

**Checklist de aprobación stakeholder:**
- [ ] El flujo principal cubre la operación real esperada.
- [ ] Los flujos alternos cubren excepciones de negocio.
- [ ] El contrato funcional del PDF es suficiente comercialmente.
- [ ] El contrato funcional de WhatsApp es práctico y usable.

---

## Fase 4: Priorización y Plan de Releases

**Objetivo de fase:** Ordenar alcance por valor/riesgo y definir roadmap de entrega (MVP, v1, v1.1).

**Entregables:**
- Priorización MoSCoW aprobada.
- Definición de alcance por release.
- Registro de riesgos funcionales por recorte.
- Decisiones formales de diferimiento.

**Criterios de entrada:**
- Gate 3 aprobado.

**Criterios de salida (Gate 4):**
- MVP definido con criterios de aceptación cerrados.
- Riesgos de funcionalidades diferidas aceptados por negocio.
- Alcance congelado para ciclo de ejecución.

**Responsables sugeridos (perfil):**
- Product Owner.
- Sponsor de Negocio.
- Analista de Requisitos.

**Checklist de aprobación stakeholder:**
- [ ] El MVP cubre el valor mínimo de negocio.
- [ ] El alcance diferido está justificado.
- [ ] Los riesgos por diferimiento son aceptables.
- [ ] El roadmap de releases está aprobado.

---

## Fase 5: Preparación de Validación y Calidad

**Objetivo de fase:** Definir cómo se verificará formalmente el cumplimiento funcional antes de cierre.

**Entregables:**
- Matriz de trazabilidad (FR/NFR -> criterios -> validación).
- Catálogo de escenarios de validación funcional.
- Criterios de Go/No-Go de negocio.

**Criterios de entrada:**
- Gate 4 aprobado.

**Criterios de salida (Gate 5):**
- Trazabilidad completa sobre alcance vigente.
- Criterios Go/No-Go aprobados por sponsor.

**Responsables sugeridos (perfil):**
- QA Funcional / Analista de Calidad.
- Analista de Requisitos.
- Product Owner.

**Checklist de aprobación stakeholder:**
- [ ] Cada requisito crítico tiene forma de validación.
- [ ] Se puede demostrar cumplimiento de MVP.
- [ ] Criterios de aceptación final son auditables.

---

## Fase 6: Validación Integral y Aceptación de Negocio

**Objetivo de fase:** Ejecutar validación funcional integral y formalizar aceptación.

**Entregables:**
- Acta de validación funcional por flujo.
- Registro de hallazgos y resolución.
- Acta de aceptación de negocio.

**Criterios de entrada:**
- Gate 5 aprobado.

**Criterios de salida (Gate 6):**
- Criterios Go/No-Go en estado Go.
- Hallazgos críticos cerrados o aceptados formalmente.
- Aceptación formal por stakeholders decisores.

**Responsables sugeridos (perfil):**
- Sponsor de Negocio.
- Product Owner.
- QA Funcional.
- Operador representante de usuario final.

**Checklist de aprobación stakeholder:**
- [ ] Se validaron todos los flujos críticos.
- [ ] No existen bloqueantes abiertos.
- [ ] Existe aceptación formal para liberar.

---

## Fase 7: Cierre, Transferencia y Mejora Continua

**Objetivo de fase:** Cerrar ciclo, transferir conocimiento y definir backlog post-lanzamiento.

**Entregables:**
- Documento de lecciones aprendidas.
- Backlog post-lanzamiento priorizado.
- Plan de seguimiento de métricas de éxito.

**Criterios de entrada:**
- Gate 6 aprobado.

**Criterios de salida (Gate 7):**
- Cierre formal del proyecto/release realizado.
- Plan de mejora continua acordado.

**Responsables sugeridos (perfil):**
- Product Owner.
- Analista de Requisitos.
- Sponsor de Negocio.

**Checklist de aprobación stakeholder:**
- [ ] Se documentaron aprendizajes clave.
- [ ] El backlog posterior está priorizado.
- [ ] El plan de seguimiento quedó acordado.

---

## Governance de Gates

- Gate owner por defecto: Product Owner.
- Aprobadores mínimos por gate: Sponsor de Negocio + Product Owner + Analista de Requisitos.
- Evidencia mínima para aprobar gate:
  - Entregables de fase completos.
  - Checklist de fase marcado.
  - Registro de decisiones y riesgos actualizado.

---

## RACI sugerido (alto nivel)

- **Sponsor de Negocio:** Aprueba alcance, prioridades y aceptación final.
- **Product Owner:** Responsable de decisión funcional y continuidad de fases.
- **Analista de Requisitos:** Responsable de consistencia documental y trazabilidad.
- **QA Funcional:** Responsable de estrategia y evidencia de validación.
- **Representante Operativo:** Valida utilidad real de flujos de negocio.

---

## Regla de Control de Cambios

Todo cambio de alcance posterior al Gate 4 debe incluir:
- Justificación de negocio.
- Impacto en fases y entregables.
- Riesgo por introducir el cambio.
- Aprobación explícita del gate owner.
