/**
 * 로컬 개발 환경 한 번에 띄우기: `npm run dev:local`
 * 1) 개발용 로컬 DB(.wrangler/state)에 마이그레이션 적용
 * 2) 개발용 사용자 + 로그인 세션을 넣음 (Google 로그인 없이 접속)
 * 3) API 서버(wrangler pages dev, 8788)와 화면(Vite, 5173)을 함께 실행
 *    Vite 프록시가 /api 요청에 개발용 세션 쿠키를 붙여 주므로 바로 로그인된 상태가 됩니다.
 * 운영 · 미리보기 DB와 테스트 DB(.wrangler/test-state)는 건드리지 않습니다. 종료는 Ctrl+C.
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const STATE = join(ROOT, '.wrangler', 'state')
const WRANGLER = join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js')
const VITE = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
const APP_URL = 'http://localhost:5173'

const DEV_USER = { id: 'dev-user', email: 'dev@local.test', name: '개발자' }
const DEV_TOKEN = 'dev-local-session-token'

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
const q = (s: string) => `'${s.replace(/'/g, "''")}'`

function wrangler(args: string[]) {
  const r = spawnSync(process.execPath, [WRANGLER, ...args], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, CI: '1' } })
  if (r.status !== 0) {
    console.error(r.stdout, r.stderr)
    process.exit(1)
  }
}

console.log('· 로컬 DB 마이그레이션 적용 중...')
mkdirSync(join(ROOT, 'dist'), { recursive: true }) // 화면은 Vite가 제공하므로 빌드 결과는 필요 없음
wrangler(['d1', 'migrations', 'apply', 'planner-db', '--local', '--persist-to', STATE])

console.log('· 개발용 사용자 준비 중...')
const seedFile = join(ROOT, '.wrangler', 'dev-seed.sql')
writeFileSync(
  seedFile,
  [
    `INSERT OR IGNORE INTO users (id, email, name) VALUES (${q(DEV_USER.id)}, ${q(DEV_USER.email)}, ${q(DEV_USER.name)});`,
    `INSERT OR REPLACE INTO sessions (id, user_id, expires_at) VALUES (${q(sha256(DEV_TOKEN))}, ${q(DEV_USER.id)}, ${Date.now() + 30 * 86400_000});`,
  ].join('\n'),
)
wrangler(['d1', 'execute', 'planner-db', '--local', '--persist-to', STATE, '--file', seedFile])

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
  '--show-interactive-dev-session=false',
])
run('화면(Vite)', [VITE, '--strictPort'], { DAILUMI_DEV_SID: DEV_TOKEN })

console.log(`\n· 준비되면 ${APP_URL} 을 여세요. (개발용 계정으로 자동 로그인)\n`)
