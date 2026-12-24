import { defineConfig } from 'vite';

// Relative base supports GitHub Pages subpath deployment; keep Three ESM direct.
export default defineConfig({
  base: './',
  optimizeDeps: { exclude: ['three'] },
  build: { emptyOutDir: true },
});
