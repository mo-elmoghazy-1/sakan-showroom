import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Preview build for hosts that serve one sandboxed HTML page (e.g. a Claude artifact):
// JS and CSS are inlined into index.html; photos stay as separate files in photos/.
// For real hosting use `npm run build` (code-split chunks, see vite.config.ts).
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
  build: { outDir: 'dist-artifact', minify: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 6000 },
});
