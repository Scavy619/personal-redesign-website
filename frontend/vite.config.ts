import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  // The asset prefix only applies to the production bundle served by Django;
  // the dev server must keep base "/" so deep routes work.
  base: command === 'build' ? '/static/core/dist/' : '/',
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8001',
    },
  },
  build: {
    // Vite's default content-hashed filenames keep entry and chunk import
    // URLs consistent — fixed names once caused the entry to load twice
    // (hashed URL from HTML + unhashed "./app.js" from chunk imports),
    // duplicating React/Router at runtime. Django serves the generated
    // index.html, so no fixed names are needed.
    outDir: '../core/static/core/dist',
    emptyOutDir: true,
  },
}))
