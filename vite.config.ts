import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    // 핸드폰에서 HMR(실시간 코드 반영) 연결을 위한 설정
    hmr: {
      host: '172.30.1.46',
    },
  },
});
