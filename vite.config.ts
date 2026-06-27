import { defineConfig } from 'vite'

// Project page served at https://<user>.github.io/pdfx-web/
export default defineConfig({
  base: '/pdfx-web/',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000
  }
})
