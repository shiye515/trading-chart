import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dev-only playground for the chart component. It is not part of the library
// build (`vite.config.ts`) and never ships in `dist/`.
export default defineConfig({
  root: 'playground',
  plugins: [react()],
  server: { port: 5174 },
})
