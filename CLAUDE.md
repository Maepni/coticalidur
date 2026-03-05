# cotigo — CLAUDE.md

## Stack
- Backend: `backend/` — Node.js + Express + TypeScript (`tsx` dev, `vitest` tests)
- Frontend: `frontend/` — React 18 + Vite + TypeScript
- BD: Neon PostgreSQL
- Workspace: `npm workspaces` — instalar deps por separado en cada paquete

## Comandos frecuentes
- `cd backend && npm run dev` / `cd frontend && npm run dev`
- `cd backend && npx vitest run --reporter=verbose`
- `cd frontend && npx vitest run --reporter=verbose`
- `cd backend && npm run db:migrate` — aplica todas las SQL de `migrations/` en orden
- `cd backend && npm run db:seed-dev` — inserta empresa dev en Neon (**ejecutar tras db:migrate la primera vez**)

## Spec (fuente única de verdad)
- Funcional: `docs/specifications/especificacion-detallada-cotigo-v1.0.md`
- Técnica:   `docs/technical/technical-spec-gpc-cotizador-v1.0.md`
- Checklist: `docs/plans/CHECKLIST-MODULOS.md`
- Citar FR/§ en comentarios al implementar reglas de negocio.

## Arquitectura — patrones obligatorios
- **DI en routers**: `export function createXxxRouter(service: XxxService): Router`
  Pool solo instanciado en `app.ts`; nunca en controladores ni tests.
- **Dominio puro**: lógica de negocio en `domain/` (funciones sin efectos secundarios).
  Misma regla duplicada en `backend/src/domain/` y `frontend/src/domain/`.
- **Split de dominio**: backend recibe producto crudo y calcula `precioFinal`; frontend recibe `Producto` ya enriquecido por la API.
- **NodeNext modules**: los imports entre archivos TS usan extensión `.js` (vitest los resuelve).

## Testing
- Backend (sin transacción): mock de Pool → `{ query: vi.fn() } as unknown as Pool`
- Backend (con transacción): `{ connect: vi.fn().mockResolvedValue({ query: vi.fn(), release: vi.fn() }), query: vi.fn() } as unknown as Pool`
- Backend: **no** importar `db/client.ts` ni `config/env.ts` en tests (lanzan sin env vars).
- Frontend: `renderHook` + `act` de `@testing-library/react`; setup en `src/__tests__/setup.ts`.
- Config vitest: `backend/vitest.config.ts` (env: node) y `frontend/vitest.config.ts` (env: jsdom).
- PDF: `buildPdfContent(cotizacion)` es función pura exportada de `cotizacion-pdf.service.ts`; testear sin generar PDF real.

## Reglas de negocio críticas
- FR-004: `precioFinal = oferta` si `oferta > 0 && oferta < precio`, si no `precio`.
- FR-005/§16: `stock = 0` o `stock = null` → agotado (no agregable).
- FR-006: cantidad puede superar stock sin advertencia.
- FR-008: numeración `COT-YYYYMMDD-0001`, zona horaria `America/Lima`.
- FR-010: dirección en PDF solo si `!empresa.es_comercio_online`.
- FA-03: confirmación bloqueada si algún producto ya no existe → `AppError(422, 'PRODUCT_NOT_FOUND')`.

## Modelo de despliegue
- Una instancia por cliente (clon del repo). No hay login de usuario: cualquier visitante cotiza.
- `COMPANY_ID` (env var requerida) identifica la empresa fija del despliegue.
- `JWT_SECRET` eliminado. No implementar flujo login/refresh/logout.

## Diseño / Frontend
- Identidad visual: `docs/identidad.md` — paleta, tipografías, tono. Leer antes de tocar CSS.
- CSS: 4 archivos en `frontend/src/styles/`: `global.css` (tokens), `layout.css` (shell 2-col), `catalog.css`, `quotation.css`.
- Tokens principales (Calidur): `--c-red #FF0000` (CTA), `--c-cyan #25FCFF` (focus), `--c-graphite #111111` (texto), `--c-fog #F9F9F9` (bg). Los alias `--c-navy`, `--c-lime` siguen existiendo apuntando a los nuevos valores.
- Tipografías: Space Grotesk 600/700 (headings) + Inter 400/600 (UI), cargadas en `index.html`.

## Imágenes
- Esta instancia (Calidur) usa Google Drive. Formato correcto en `imagen_url`: `https://lh3.googleusercontent.com/d/FILE_ID=w500`
- La URL `drive.google.com/thumbnail?id=...` tiene redirect que falla con `loading="lazy"` en el browser; usar siempre el formato `lh3` directo.
- `cloudinaryPublicId` eliminado de tipos y service — no aplica.

## Setup de nueva instancia
1. `cd backend && npm run db:migrate`
2. INSERT en tabla `empresas` (nombre, email, teléfono, es_comercio_online, tagline)
3. Actualizar `COMPANY_ID` en `backend/.env` con el UUID retornado

## Gotchas
- `psql` ignora `DATABASE_URL` como variable de entorno — siempre pasar la URL como argumento: `psql "postgresql://..."`.
- `UPDATE ... RETURNING ... LIMIT n` no es SQL válido; usar SELECT separado para verificar tras un UPDATE.
- `config/env.ts` llama `requireEnv()` al importarse → lanza si falta env var.
- CSS: sin framework instalado; usar `frontend/src/styles/` con CSS custom properties.
- `tsx` no carga `.env` automáticamente → todos los scripts usan `--env-file=.env`.
- `import.meta.dirname` es `undefined` en tsx CJS → usar `path.resolve(process.cwd(), ...)`.
- `requireAuth` inyecta `COMPANY_ID` desde env (sin JWT). Una instancia = un cliente. `COMPANY_ID` debe ser UUID válido en tabla `empresas`.
- tsx y deps están en root `node_modules/` (workspace); no buscar en `backend/node_modules/`. Ídem `pdfkit` y `@types/pdfkit`.
- Migraciones en Neon: `000` (schema GPC), `001` (cotizaciones), `002` (empresas) — las 3 son estructurales, sin semilla. Semilla dev separada: `seed-dev.sql`.
