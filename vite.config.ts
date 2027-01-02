import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : собранную игру можно открыть из любой папки сайта.
export default defineConfig({
  base: './',
  // разметка идёт через src/i18n/jsx-runtime.ts: там тексты переводятся на язык игрока
  plugins: [react({ jsxImportSource: '@i18n' })],
  resolve: { alias: { '@i18n': '/src/i18n' } },
  // заранее собрать все зависимости, чтобы первый запуск прошёл без перезагрузок
  optimizeDeps: {
    entries: ['index.html', 'src/**/*.{ts,tsx}'],
    include: ['react/jsx-runtime', 'react/jsx-dev-runtime'],
    // это наш код, а не библиотека: во второй копии язык игрока остался бы русским
    exclude: ['@i18n/jsx-runtime', '@i18n/jsx-dev-runtime'],
  },
  server: { port: 5173, open: true },
  build: { target: 'es2023', chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 },
});
