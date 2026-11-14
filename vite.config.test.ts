import { afterEach, expect, it } from 'vitest';
import { createServer, type ViteDevServer } from 'vite';
import { request } from 'node:http';

const tunnelHost = 'technologies-und-gem-contract.trycloudflare.com';
let server: ViteDevServer | undefined;
let previousTunnelHost: string | undefined;

function getStatusCode(port: number, host: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const req = request({
      hostname: '127.0.0.1',
      port,
      path: '/',
      headers: { host: `${host}:${port}` },
    }, (response) => {
      response.resume();
      resolve(response.statusCode ?? 0);
    });
    req.on('error', reject);
    req.end();
  });
}

afterEach(async () => {
  await server?.close();
  server = undefined;

  if (previousTunnelHost === undefined) {
    delete process.env.TUNNEL_HOST;
  } else {
    process.env.TUNNEL_HOST = previousTunnelHost;
  }
  previousTunnelHost = undefined;
});

it('allows the configured tunnel host and blocks unlisted hosts', async () => {
  previousTunnelHost = process.env.TUNNEL_HOST;
  process.env.TUNNEL_HOST = tunnelHost;

  server = await createServer({
    configFile: './vite.config.ts',
    logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0, strictPort: true },
  });
  await server.listen();

  const address = server.httpServer?.address();
  if (!address || typeof address === 'string') {
    throw new Error('Vite did not bind to a TCP port');
  }

  expect(server.config.server.allowedHosts).toContain(tunnelHost);

  expect(await getStatusCode(address.port, tunnelHost)).toBe(200);
  expect(await getStatusCode(address.port, 'unlisted.example.com')).toBe(403);
});
