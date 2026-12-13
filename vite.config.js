import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// GitHub Pages 주소(https://jeonggguk.github.io/MomLog/)에서 파일을 찾도록
// 배포 빌드에만 저장소 이름을 base로 붙인다. 로컬 개발은 기존 주소 그대로 둔다.
export default defineConfig(({ command }) => ({
  plugins: [vue()],
  base: command === 'build' ? '/MomLog/' : '/',
}))
