import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api/v1': {
        // Use 127.0.0.1 (not "localhost"): Node resolves "localhost" to IPv6 ::1
        // first, but the backend (uvicorn --host 0.0.0.0) listens on IPv4 only,
        // which caused "ECONNREFUSED ::1:8002".
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
