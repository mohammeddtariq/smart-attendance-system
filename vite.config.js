import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { mockApiPlugin } from './mock/plugin.js'

export default defineConfig({
  plugins: [react(), mockApiPlugin()],
  server: { host: '127.0.0.1', port: 5173, allowedHosts: ['.trycloudflare.com'] },
  preview: { host: '127.0.0.1', port: 4173 },
})
