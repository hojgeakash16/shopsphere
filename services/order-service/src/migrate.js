// Applies migrations/*.sql in order, once each.
import fs from 'node:fs/promises';
import pg from 'pg';

const dir = new URL('../migrations/', import.meta.url);
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  // Lock so that two replicas cannot migrate at the same time.
  await db.query('SELECT pg_advisory_lock(727272)');
  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())');
  for (const name of (await fs.readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    const done = await db.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name]);
    if (done.rowCount) continue;
    await db.query('BEGIN');
    await db.query(await fs.readFile(new URL(name, dir), 'utf8'));
    await db.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
    await db.query('COMMIT');
    console.log('applied', name);
  }
} finally {
  await db.end();
}
