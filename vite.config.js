import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const SERVER_PORT = process.env.PORT || 3000

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // Dev: the Vite page talks to the socket.io server through this proxy,
    // so the client always connects to its own origin.
    proxy: {
      '/socket.io': { target: `http://localhost:${SERVER_PORT}`, ws: true }
    }
  }
})
