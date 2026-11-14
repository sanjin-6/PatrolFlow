export function getApiPort(value: string | undefined): number {
  if (value === undefined || value === '') return 3001;
  if (!/^\d+$/.test(value)) throw new Error('API_PORT must be a valid TCP port');
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('API_PORT must be a valid TCP port');
  return port;
}
