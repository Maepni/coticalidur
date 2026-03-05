// Carga y valida variables de entorno al inicio
// Falla rápido si faltan variables críticas.
//
// Modelo de despliegue: una instancia por cliente (clon).
// COMPANY_ID identifica la empresa fija del despliegue; no hay login de usuario.

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Variable de entorno requerida: ${key}`);
  return value;
}

export const config = {
  port: parseInt(process.env['PORT'] ?? '3001', 10),
  nodeEnv: process.env['NODE_ENV'] ?? 'development',
  databaseUrl: requireEnv('DATABASE_URL'),
  companyId: requireEnv('COMPANY_ID'),
  tzCotizacion: process.env['TZ_COTIZACION'] ?? 'America/Lima',
  corsOrigin: process.env['CORS_ORIGIN'] ?? 'http://localhost:5173',
} as const;
