import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : собранную игру можно открыть из любой папки сайта.
export default defineConfig({
  base: './',
  plugins: [react()],
  // заранее собрать все зависимости, чтобы первый запуск прошёл без перезагрузок
  optimizeDeps: { entries: ['index.html', 'src/**/*.{ts,tsx}'] },
  server: { port: 5173, open: true },
  build: { target: 'es2023', chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 },
});
