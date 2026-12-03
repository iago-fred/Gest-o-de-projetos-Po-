import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    enabled: false,
  },
  server: {
    hmr: true,
  },
  plugins: [react()],
})
