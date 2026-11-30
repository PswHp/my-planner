import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// `npm run dev:local` 이 넘겨주는 개발용 세션 토큰. 있으면 /api 요청에 쿠키로 붙여 자동 로그인
const devSid = process.env.DAILUMI_DEV_SID

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // API 요청은 `npm run dev:api`(wrangler, 8788)로 전달
      '/api': {
        target: 'http://localhost:8788',
        changeOrigin: false,
        ...(devSid && { headers: { cookie: `sid=${devSid}` } }),
      },
    },
  },
})
