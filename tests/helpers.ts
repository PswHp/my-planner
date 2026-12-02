/**
 * API 테스트 공통 도구
 * - 서버는 tests/setup.ts 가 테스트 전에 띄웁니다 (wrangler pages dev, 테스트 전용 로컬 DB).
 * - 테스트 파일마다 다른 사용자로 로그인해서 서로의 데이터가 섞이지 않게 합니다.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export const ROOT = join(import.meta.dirname, '..')
/** 테스트 전용 로컬 DB 위치 (개발용 .wrangler/state 와 분리) */
export const STATE = join(ROOT, '.wrangler', 'test-state')
export const WRANGLER = join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js')

/** 테스트 서버의 보호소 공동 목표 주 = 이번 주 (한국 시간 월요일) */
export const GOAL_TEST_WEEK = (() => {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(),
  )
  const ms = Date.parse(`${today}T00:00:00Z`)
  return new Date(ms - ((new Date(ms).getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10)
})()

export const PORT = 8799
export const BASE = `http://127.0.0.1:${PORT}`

/** setup.ts 가 미리 만들어 두는 테스트 사용자들 (테스트 파일당 하나씩) */
export const TEST_USERS = [
  'events',
  'blocks',
  'eventSeries',
  'blockSeries',
  'tasks',
  'misc',
  'intruder',
  'leaver',
  'returner',
  'keeper',
  'notices',
  'animals',
  'shop',
  'ledger',
  'gacha',
  'pity',
  'donorA',
  'donorB',
  'donorC',
  'donorD',
  'bystander',
  'taskScope',
  'streak',
  'welcome',
] as const
export type TestUser = (typeof TEST_USERS)[number]

export const tokenOf = (user: TestUser) => `test-session-token-${user}`
export const userIdOf = (user: TestUser) => `test-user-${user}`
export const emailOf = (user: TestUser) => `${user}@test.local`
/** setup.ts 가 넣어 두는 만료된 세션의 토큰 */
export const EXPIRED_TOKEN = 'test-session-token-expired'

/**
 * wrangler CLI 실행 — 네트워크가 불안정하면 CLI가 가끔 'fetch failed'로 실패하므로 2번까지 다시 시도
 * (로컬 DB 작업이라 결과에는 영향 없음. 업데이트 확인 · 통계 전송은 끔)
 */
export function wrangler(args: string[]) {
  const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', NO_UPDATE_NOTIFIER: '1' }
  let last = ''
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = spawnSync(process.execPath, [WRANGLER, ...args], { cwd: ROOT, encoding: 'utf8', env })
    if (r.status === 0) return r.stdout
    last = `${r.stdout}
${r.stderr}`
    if (!/fetch failed|ECONNRESET|ETIMEDOUT|EAI_AGAIN/i.test(last)) break // 네트워크 문제가 아니면 바로 실패
  }
  throw new Error(`wrangler ${args.join(' ')} 실패
${last}`)
}

/**
 * 테스트 DB의 SQLite 파일을 Node 내장 SQLite로 직접 엶
 * (예전에는 쿼리마다 wrangler CLI를 띄워 한 번에 ~2초가 걸리고, 네트워크가 끊기면 'fetch failed'로 실패했음)
 * 로컬 D1은 WAL 모드 SQLite 파일이라 API 서버(workerd)가 열어 둔 상태에서도 함께 읽고 쓸 수 있음
 */
let testDb: DatabaseSync | null = null
function openTestDb(): DatabaseSync {
  if (testDb) return testDb
  const dir = join(STATE, 'v3', 'd1', 'miniflare-D1DatabaseObject')
  const file = readdirSync(dir).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite')
  if (!file) throw new Error(`테스트 DB 파일이 없음: ${dir}`)
  testDb = new DatabaseSync(join(dir, file))
  testDb.exec('PRAGMA busy_timeout = 5000') // API 서버가 쓰는 중이면 잠깐 기다림
  return testDb
}

/**
 * 테스트 DB에 직접 SQL 실행 (API로 볼 수 없는 것을 확인할 때만)
 * 한 문장이면 결과 행을 돌려주고, 여러 문장(;로 구분)이면 차례로 실행만 하고 빈 목록
 */
export function dbQuery<T = Record<string, unknown>>(sql: string): T[] {
  const db = openTestDb()
  const text = sql.trim().replace(/;$/, '')
  if (text.includes(';')) {
    db.exec(text)
    return []
  }
  // 내장 SQLite의 행은 프로토타입 없는 객체라 일반 객체로 바꿔 둠 (deepStrictEqual 비교용)
  return db
    .prepare(text)
    .all()
    .map((row) => ({ ...row }) as T)
}

export interface Res<T = any> {
  status: number
  body: T
  headers: Headers
}

export interface Client {
  get<T = any>(path: string): Promise<Res<T>>
  post<T = any>(path: string, body?: unknown): Promise<Res<T>>
  patch<T = any>(path: string, body?: unknown): Promise<Res<T>>
  put<T = any>(path: string, body?: unknown): Promise<Res<T>>
  del<T = any>(path: string, body?: unknown): Promise<Res<T>>
}

export async function request<T = any>(method: string, path: string, opts: { body?: unknown; headers?: Record<string, string> } = {}) {
  const headers: Record<string, string> = { ...opts.headers }
  if (opts.body !== undefined) headers['content-type'] = 'application/json'
  const r = await fetch(BASE + path, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) })
  const text = await r.text()
  let body: unknown = text
  try {
    body = JSON.parse(text)
  } catch {
    /* JSON이 아니면 문자열 그대로 */
  }
  return { status: r.status, body: body as T, headers: r.headers }
}

/** 로그인된 사용자로 요청 (상태 변경 요청에는 이 사이트의 Origin 헤더를 붙임) */
export function client(user: TestUser): Client {
  const call = (method: string) => (path: string, body?: unknown) =>
    request(method, path, { body, headers: { cookie: `sid=${tokenOf(user)}`, ...(method === 'GET' ? {} : { origin: BASE }) } })
  return { get: call('GET'), post: call('POST'), patch: call('PATCH'), put: call('PUT'), del: call('DELETE') }
}

/** 상태 코드 확인 (실패하면 응답 본문을 함께 보여줌) */
export function expectStatus(res: Res, status: number) {
  assert.equal(res.status, status, `expected ${status}, got ${res.status}: ${JSON.stringify(res.body)}`)
}

/** 하루치 블록 목록 */
export async function blocksOn(c: Client, date: string, to = date) {
  const res = await c.get(`/api/blocks?from=${date}&to=${to}`)
  expectStatus(res, 200)
  return res.body as any[]
}

/** 기간 안의 일정 목록 */
export async function eventsOn(c: Client, from: string, to = from) {
  const res = await c.get(`/api/events?from=${from}&to=${to}`)
  expectStatus(res, 200)
  return res.body as any[]
}
