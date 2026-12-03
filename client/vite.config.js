// Vite dev server config. Requests to /api are proxied to the Express server so the
// browser sees one origin (cookies work without CORS).
// AI-assisted: generated with Claude (Anthropic), reviewed by the student.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
});
