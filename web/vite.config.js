import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Bouwt naar het Python-pakket, zodat `ridebase` de app zelf serveert.
export default defineConfig({
  plugins: [vue()],
  build: { outDir: '../ridebase/static/app', emptyOutDir: true, chunkSizeWarningLimit: 800 },
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
})
