import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  envDir: '..',
  server: {
    port: 5173,
  },
  base: process.env.NODE_ENV === 'production' ? '/MomLog/' : '/',
})
