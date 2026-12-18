import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Mientras desarrollas, la página vive en el puerto 5173 y la API en el 3000.
// El proxy pasa a la API todo lo que empiece por /api o /subidas.
const api = 'http://127.0.0.1:3000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': api, '/subidas': api } },
});
