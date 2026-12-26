import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dev-only playground for the chart component. It is not part of the library
// build (`vite.config.ts`) and never ships in `dist/`.
const playgroundRoot = fileURLToPath(new URL('./playground/', import.meta.url))

export default defineConfig({
  root: playgroundRoot,
  plugins: [react()],
  server: { port: 5174 },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        desktop: resolve(playgroundRoot, 'index.html'),
        feature: resolve(playgroundRoot, 'feature.html'),
        minimal: resolve(playgroundRoot, 'minimal.html'),
        pc: resolve(playgroundRoot, 'pc/index.html'),
        mobile: resolve(playgroundRoot, 'mobile.html'),
      },
    },
  },
})
