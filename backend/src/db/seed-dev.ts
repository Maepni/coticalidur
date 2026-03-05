// Seed de desarrollo — inserta empresa de prueba para el bypass de auth
// Uso: npm run db:seed-dev
// NUNCA ejecutar en producción.

import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

const databaseUrl = process.env['DATABASE_URL'];
if (!databaseUrl) {
  console.error('[seed-dev] ERROR: DATABASE_URL no está definida');
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  const sqlPath = path.resolve(process.cwd(), 'src/db/seed-dev.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  const client = await pool.connect();
  try {
    console.log('[seed-dev] Insertando empresa de desarrollo...');
    await client.query(sql);
    console.log('[seed-dev] ✓ OK — empresa seed lista.');
  } catch (err) {
    console.error('[seed-dev] Error:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
