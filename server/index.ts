import 'dotenv/config';
import express from 'express';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { createApp } from './app';
import { pool } from './db';

const host = process.env.HOST ?? '127.0.0.1';
const port = Number.parseInt(process.env.PORT ?? '3001', 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid TCP port');
if (host !== '127.0.0.1' && host !== 'localhost') {
  throw new Error('Remote binding is disabled until authentication is configured. Keep HOST at 127.0.0.1 for local use.');
}

const app = createApp(pool);
const distPath = resolve(process.cwd(), 'dist');
if (existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((_request, response) => response.sendFile(resolve(distPath, 'index.html')));
}

try {
  await pool.query('SELECT 1');
  app.listen(port, host, () => console.info(`PatrolFlow API listening on http://${host}:${port}`));
} catch (error) {
  console.error('Unable to connect to PostgreSQL. Verify DATABASE_URL and network access.', error);
  process.exitCode = 1;
  await pool.end();
}
