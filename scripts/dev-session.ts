/**
 * 로컬 개발용 계정 · 로그인 세션 (npm run dev:local 전용)
 * - dev-local.ts: 시작할 때 세션을 넣음
 * - vite.config.ts: 로컬에서 '로그인'을 누르면 세션을 다시 넣고 바로 로그인 (로그아웃 테스트 후 복구용)
 * 개발용 로컬 DB(.wrangler/state)만 건드립니다.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// import.meta.url 기준 (vite.config.ts에서 번들돼도 원래 파일 위치를 가리킴)
export const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const STATE = join(ROOT, '.wrangler', 'state')
export const WRANGLER = join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js')

export const DEV_USER = { id: 'dev-user', email: 'dev@local.test', name: '개발자' }
export const DEV_TOKEN = 'dev-local-session-token'

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
const q = (s: string) => `'${s.replace(/'/g, "''")}'`

/** wrangler 실행. 실패하면 출력과 함께 false */
export function wrangler(args: string[]): { ok: boolean; output: string } {
  const r = spawnSync(process.execPath, [WRANGLER, ...args], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, CI: '1' } })
  return { ok: r.status === 0, output: `${r.stdout}\n${r.stderr}` }
}

/** 개발용 사용자(없으면 만들고)와 30일짜리 로그인 세션을 넣음 — 몇 번을 실행해도 안전 */
export function seedDevSession() {
  mkdirSync(join(ROOT, '.wrangler'), { recursive: true })
  const seedFile = join(ROOT, '.wrangler', 'dev-seed.sql')
  writeFileSync(
    seedFile,
    [
      `INSERT OR IGNORE INTO users (id, email, name) VALUES (${q(DEV_USER.id)}, ${q(DEV_USER.email)}, ${q(DEV_USER.name)});`,
      `INSERT OR REPLACE INTO sessions (id, user_id, expires_at) VALUES (${q(sha256(DEV_TOKEN))}, ${q(DEV_USER.id)}, ${Date.now() + 30 * 86400_000});`,
    ].join('\n'),
  )
  return wrangler(['d1', 'execute', 'planner-db', '--local', '--persist-to', STATE, '--file', seedFile])
}
