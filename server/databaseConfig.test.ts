import { describe, expect, it } from 'vitest';
import { getDatabaseUrl } from './databaseConfig';

describe('PostgreSQL connection configuration', () => {
  it('requires a URL with username and password without exposing credentials', () => {
    expect(() => getDatabaseUrl(undefined)).toThrow('DATABASE_URL is required');
    expect(() => getDatabaseUrl('postgresql://db.example.com:5432/patrolflow')).toThrow(
      'DATABASE_URL is missing its username or password',
    );
    expect(() => getDatabaseUrl('postgresql://patrol-user@db.example.com:5432/patrolflow')).toThrow(
      'DATABASE_URL is missing its username or password',
    );
  });

  it('accepts a PostgreSQL URL with encoded credentials', () => {
    const url = 'postgresql://patrol-user:p%40ss%3Aword@db.example.com:5432/patrolflow?sslmode=require';
    expect(getDatabaseUrl(url)).toBe(url);
  });

  it('rejects unsupported protocols and malformed escaping', () => {
    expect(() => getDatabaseUrl('https://user:password@example.com/database')).toThrow(
      'DATABASE_URL must use the postgres:// or postgresql:// protocol',
    );
    expect(() => getDatabaseUrl('postgresql://user:bad%ZZ@example.com/database')).toThrow(
      'DATABASE_URL contains invalid percent-encoding',
    );
  });
});
