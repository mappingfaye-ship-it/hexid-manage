import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// URL: https://mappingfaye-ship-it.github.io/hexid-manage/
// Le base DOIT correspondre au nom du repo GitHub Pages.
export default defineConfig({
  base: '/hexid-manage/',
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
