import { defineConfig } from 'vite';

// Relative base, so the build works at any path (/v10-claude/, a CDN folder, a root domain).
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 4190 },
  build: { target: 'esnext', chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 },
});
