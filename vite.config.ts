import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// SITE_URL (예: https://계정.github.io/저장소) 의 경로가 곧 base 경로입니다. 없으면 '/'.
const base = new URL(process.env.SITE_URL ?? 'http://localhost/').pathname.replace(/\/?$/, '/');

export default defineConfig(({ command }) => ({
  base,
  plugins: [react()],
  // 빌드는 publicDir를 쓰지 않습니다. 생성물은 postbuild가 공개 글만 dist로 복사합니다.
  publicDir: command === 'serve' ? 'generated' : false,
}));
