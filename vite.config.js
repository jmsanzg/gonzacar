import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/gonzacar/',
  plugins: [vue()],
  server: { host: true },
})
