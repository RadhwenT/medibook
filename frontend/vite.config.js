import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Le front est une simple application statique : il appelle uniquement l'API Gateway.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
})
