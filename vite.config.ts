import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { API_PORT = '3001', TUNNEL_HOST } = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      allowedHosts: TUNNEL_HOST ? ['localhost', TUNNEL_HOST] : undefined,
      proxy: {
        '/api': `http://127.0.0.1:${API_PORT}`,
      },
    },
  };
});
