import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Dev: UI 5174 da, API so'rovlari backendga (3001) uzatiladi.
// Build: dist/ ni backend o'zi beradi, shuning uchun hamma manzillar nisbiy (/api).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    strictPort: true,
    host: true,
    proxy: {
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
  preview: { port: 5174, strictPort: true },
})
