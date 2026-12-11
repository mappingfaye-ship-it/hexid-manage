import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Pour GitHub Pages en sous-dossier : définir VITE_BASE=/hexid-manage/
// ou modifier la valeur ci-dessous avant le build.
const base = process.env.VITE_BASE || './'

export default defineConfig({
  base,
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
})
