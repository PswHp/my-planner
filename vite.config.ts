import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { seedDevSession } from './scripts/dev-session.ts'

// `npm run dev:local` 이 넘겨주는 개발용 세션 토큰. 있으면 /api 요청에 쿠키로 붙여 자동 로그인
const devSid = process.env.DAILUMI_DEV_SID

/**
 * dev:local 전용: '로그인'(/api/auth/login)을 누르면 Google 대신 개발용 세션을 다시 넣고 첫 화면으로.
 * 로그아웃하면 서버가 세션을 지우므로, 이게 없으면 로컬에서 다시 로그인할 방법이 없음.
 */
function devLogin(): Plugin {
  return {
    name: 'dailumi-dev-login',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/auth/login', (_req, res) => {
        const r = seedDevSession()
        if (!r.ok) {
          res.statusCode = 500
          res.setHeader('content-type', 'text/plain; charset=utf-8')
          res.end(`개발용 로그인 실패\n${r.output}`)
          return
        }
        res.statusCode = 302
        res.setHeader('location', '/')
        res.end()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), ...(devSid ? [devLogin()] : [])],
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
