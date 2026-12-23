import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static build: the site is served as plain files (artifact or any static host).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    minify: true,            // readable source lives in src/; ship small files for fast phones
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      output: {
        manualChunks: { react: ['react', 'react-dom'], gsap: ['gsap'] },
      },
    },
  },
  server: { host: true, port: 5173 },
});
