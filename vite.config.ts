import { defineConfig } from 'vite';

// base './' para publicar en GitHub Pages en cualquier subruta.
// publicDir 'assets': las voces de assets/audio se sirven como ./audio/*.mp3
export default defineConfig({
  base: './',
  publicDir: 'assets',
  server: { port: 5173, strictPort: true },
  build: { outDir: 'dist', assetsInlineLimit: 0 },
});
