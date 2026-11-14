import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required. Copy .env.example to .env and configure your PostgreSQL connection.');
}

const pool = new Pool({ connectionString });
const migrationUrl = new URL('./migrations/001_audit_reports.sql', import.meta.url);
const migration = await readFile(fileURLToPath(migrationUrl), 'utf8');

try {
  await pool.query('CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
  const version = '001_audit_reports';
  const existing = await pool.query('SELECT version FROM schema_migrations WHERE version = $1', [version]);
  if (existing.rowCount === 0) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(migration);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
      await client.query('COMMIT');
      console.info(`Applied database migration ${version}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } else {
    console.info(`Database migration ${version} is already applied`);
  }
} finally {
  await pool.end();
}
