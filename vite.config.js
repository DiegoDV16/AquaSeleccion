/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // El servidor de desarrollo usa el proxy /backend hacia Apache.
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
  },
  server: {
    port: 5173,
    open: false,
    proxy: {
      // Redirige las llamadas de autenticacion al backend PHP servido por XAMPP.
      // El proyecto vive en htdocs/AquaSeleccion, por eso el target incluye ese prefijo.
      '/backend': {
        target: 'http://localhost/AquaSeleccion',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://127.0.0.1:8081',
        changeOrigin: true,
      },
    },
  },
});
