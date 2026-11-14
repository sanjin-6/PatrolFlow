import 'dotenv/config';
import { Pool } from 'pg';
import { getDatabaseUrl } from './databaseConfig';

export const pool = new Pool({ connectionString: getDatabaseUrl(process.env.DATABASE_URL), max: 10 });
