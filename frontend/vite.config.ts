import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En Docker, la API responde en el servicio "backend" y no en localhost.
const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const apiTarget = env?.VITE_API_PROXY || 'http://localhost:3001';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true
      }
    }
  }
});
