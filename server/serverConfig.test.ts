import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { getApiPort } from './serverConfig';

describe('API server port configuration', () => {
  it('uses a dedicated default API port', () => {
    expect(getApiPort(undefined)).toBe(3001);
    expect(getApiPort('')).toBe(3001);
  });

  it('uses API_PORT independently from the database port', () => {
    expect(getApiPort('3001')).toBe(3001);
    expect(getApiPort('5432')).toBe(5432);
  });

  it('rejects invalid API_PORT values', () => {
    expect(() => getApiPort('3001abc')).toThrow('API_PORT must be a valid TCP port');
    expect(() => getApiPort('0')).toThrow('API_PORT must be a valid TCP port');
    expect(() => getApiPort('65536')).toThrow('API_PORT must be a valid TCP port');
  });

  it('uses the same API port variable in the environment example', () => {
    const example = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
    expect(example).toMatch(/^API_PORT=3001$/m);
    expect(example).not.toMatch(/^PORT=/m);
  });
});
