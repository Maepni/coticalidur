// Runner de migraciones SQL
// Ejecuta todos los archivos .sql de migrations/ en orden numérico.
// Uso: npm run db:migrate (desde backend/)

import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

const databaseUrl = process.env['DATABASE_URL'];
if (!databaseUrl) {
  console.error('[migrate] ERROR: DATABASE_URL no está definida');
  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

async function run() {
  // path.resolve desde cwd (backend/) — script siempre se ejecuta desde esa carpeta
  const migrationsDir = path.resolve(process.cwd(), 'src/db/migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort(); // orden numérico por nombre (000_, 001_, ...)

  console.log(`[migrate] Ejecutando ${files.length} migración(es) desde ${migrationsDir}\n`);

  const client = await pool.connect();
  try {
    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      console.log(`[migrate] → ${file}`);
      await client.query(sql);
      console.log(`[migrate]   ✓ OK\n`);
    }
    console.log('[migrate] Todas las migraciones aplicadas correctamente.');
  } catch (err) {
    console.error('[migrate] Error al ejecutar migración:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
