/**
 * 로컬 개발 환경 한 번에 띄우기: `npm run dev:local`
 * 1) 개발용 로컬 DB(.wrangler/state)에 마이그레이션 적용
 * 2) 개발용 사용자 + 로그인 세션을 넣음 (Google 로그인 없이 접속)
 * 3) API 서버(wrangler pages dev, 8788)와 화면(Vite, 5173)을 함께 실행
 *    Vite 프록시가 /api 요청에 개발용 세션 쿠키를 붙여 주므로 바로 로그인된 상태가 됩니다.
 *    로그아웃한 뒤에는 '로그인' 버튼을 누르면 Google 대신 개발용 계정으로 다시 로그인됩니다.
 * 운영 · 미리보기 DB와 테스트 DB(.wrangler/test-state)는 건드리지 않습니다. 종료는 Ctrl+C.
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DEV_TOKEN, ROOT, seedDevSession, STATE, WRANGLER, wrangler } from './dev-session.ts'

const VITE = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
const APP_URL = 'http://localhost:5173'

function must(result: { ok: boolean; output: string }) {
  if (result.ok) return
  console.error(result.output)
  process.exit(1)
}

console.log('· 로컬 DB 마이그레이션 적용 중...')
mkdirSync(join(ROOT, 'dist'), { recursive: true }) // 화면은 Vite가 제공하므로 빌드 결과는 필요 없음
must(wrangler(['d1', 'migrations', 'apply', 'planner-db', '--local', '--persist-to', STATE]))

console.log('· 개발용 사용자 준비 중...')
must(seedDevSession())

const children: ChildProcess[] = []
const run = (name: string, args: string[], env: NodeJS.ProcessEnv = {}) => {
  const child = spawn(process.execPath, args, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...env } })
  child.on('exit', (code) => {
    console.log(`\n${name} 종료 (code ${code}) — 전체를 종료합니다.`)
    if (code && !stopping)
      console.log('  5173 · 8788 포트를 다른 프로그램(먼저 켜 둔 npm run dev 등)이 쓰고 있다면 그 창을 닫고 다시 실행하세요.')
    stopAll()
  })
  children.push(child)
}

let stopping = false
function stopAll() {
  if (stopping) return
  stopping = true
  for (const c of children) {
    if (!c.pid || c.exitCode !== null) continue
    // Windows에서는 자식(workerd)까지 함께 종료해야 포트가 풀림
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F'])
    else c.kill('SIGTERM')
  }
  process.exit(0)
}
process.on('SIGINT', stopAll)
process.on('SIGTERM', stopAll)

run('API 서버', [
  WRANGLER,
  'pages',
  'dev',
  'dist',
  '--port',
  '8788',
  '--persist-to',
  STATE,
  '--binding',
  `APP_URL=${APP_URL}`,
  '--binding',
  'DEV_TOOLS=1', // 로컬 전용 도구 (테스트 다이아 등)
  '--show-interactive-dev-session=false',
])
run('화면(Vite)', [VITE, '--strictPort'], { DAILUMI_DEV_SID: DEV_TOKEN })

console.log(`\n· 준비되면 ${APP_URL} 을 여세요. (개발용 계정으로 자동 로그인)\n`)
