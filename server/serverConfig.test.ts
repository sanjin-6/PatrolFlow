import { describe, expect, it } from 'vitest';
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
});
