import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// В dev-режиме фронтенд (5173) проксирует API и WebSocket на uvicorn (8080),
// поэтому CORS не нужен ни в разработке, ни в проде.
// После отката на 24ac8ff (force-push не запускает автодеплой Amvera) — новый коммит для пересборки.
const BACKEND = process.env.VITE_BACKEND_URL || 'http://127.0.0.1:8080';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: BACKEND, changeOrigin: true },
      '/ws': { target: BACKEND.replace(/^http/, 'ws'), ws: true },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Библиотеки меняются редко — отдельные файлы с долгим кешем: после деплоя
        // посетитель докачивает только код приложения, а не Three.js заново.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("/three/")) return "vendor-three";
          if (id.includes("/react") || id.includes("/scheduler/")) return "vendor-react";
          if (id.includes("@fontsource")) return undefined;
          return "vendor";
        },
      },
    },
  },
});
