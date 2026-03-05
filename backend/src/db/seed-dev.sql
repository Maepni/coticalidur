-- Seed de desarrollo: empresa de prueba para el bypass de auth (NODE_ENV=development)
-- ID fijo que coincide con DEV_AUTH.companyId en middleware/auth.ts
-- Ejecutar: npm run db:seed-dev  (o tsx --env-file=.env src/db/seed-dev.ts)
-- NUNCA ejecutar en producción.

INSERT INTO empresas (id, nombre, logo_url, tagline, email, telefono, direccion, es_comercio_online)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Empresa Demo GPC',
  NULL,
  'Calidad y servicio desde 2010',
  'ventas@demo-gpc.com',
  '999 888 777',
  'Av. Principal 123, Lima, Perú',
  FALSE
)
ON CONFLICT (id) DO NOTHING;
