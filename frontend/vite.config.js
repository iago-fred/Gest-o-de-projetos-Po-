import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Em produção na VPS o app é servido em https://il.api.br/poa/ (build arg VITE_BASE).
  base: globalThis.process?.env?.VITE_BASE || "/",
  devtools: {
    enabled: false,
  },
  server: {
    hmr: true,
  },
  plugins: [react()],
})
