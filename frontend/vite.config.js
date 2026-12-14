import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

function pagesSpaFallback() {
  return {
    name: 'pages-spa-fallback',
    apply: 'build',
    writeBundle(options) {
      const dir = options.dir || resolve('dist')
      // GitHub Pages는 파일이 없는 주소에서 404.html을 그대로 보여 준다.
      // 새로고침해도 같은 화면이 열리도록 앱 진입점을 404로도 둔다.
      copyFileSync(resolve(dir, 'index.html'), resolve(dir, '404.html'))
    },
  }
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), pagesSpaFallback()],
  envDir: '..',
  server: {
    port: 5173,
  },
  base: process.env.NODE_ENV === 'production' ? '/MomLog/' : '/',
})
