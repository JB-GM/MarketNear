import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const target = process.env.MARKETNEAR_API_TARGET ?? 'http://127.0.0.1:3000';
const parsed = new URL(target);
if (parsed.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(parsed.hostname)
  || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
  throw new Error('API de desarrollo debe ser HTTP loopback sin credenciales ni ruta.');
}
const proxy = { '/api': { target }, '/uploads': { target } };
export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
});
