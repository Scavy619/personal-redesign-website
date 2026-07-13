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
    outDir: '../core/static/core/dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        // Fixed names: WhiteNoise's manifest storage does the content-hashing.
        entryFileNames: 'assets/app.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
}))
