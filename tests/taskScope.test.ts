/** 할 일 조회 범위 줄이기 (GET /api/tasks 조건 · 완료 이력 · /api/tasks/streak) */
import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'
import { client, expectStatus } from './helpers.ts'

const c = client('taskScope')
type T = { id: string; title: string; done: number; due_date: string | null; completed_at: string | null }

async function add(title: string, due_date: string | null, done = false, completed_at: string | null = null) {
  const res = await c.post('/api/tasks', { title, due_date, created_at: '2030-01-01T09:00' })
  expectStatus(res, 201)
  if (done) expectStatus(await c.patch(`/api/tasks/${res.body.id}`, { done: true, completed_at }), 200)
  return res.body as T
}
const titles = async (path: string) => {
  const res = await c.get(path)
  expectStatus(res, 200)
  return (res.body as T[]).map((t) => t.title).sort()
}

describe('할 일 조회 조건', () => {
  before(async () => {
    await add('미완료-지난', '2030-03-01')
    await add('미완료-기간', '2030-03-15')
    await add('미완료-먼', '2030-09-01')
    await add('미완료-기한없음', null)
    await add('완료-기간', '2030-03-10', true, '2030-03-10T10:00')
    await add('완료-지난', '2030-02-01', true, '2030-02-01T10:00')
    await add('완료-기한없음', null, true, '2030-03-11T10:00')
  })

  test('조건 없으면 전체 (예전과 같음)', async () => {
    assert.equal((await titles('/api/tasks')).length, 7)
  })

  test('open=1: 미완료 전부 (지난 · 먼 · 기한 없음 포함) — 타임 블록', async () => {
    assert.deepEqual(await titles('/api/tasks?open=1'), ['미완료-기간', '미완료-기한없음', '미완료-먼', '미완료-지난'])
  })

  test('open=1 + 기간: 미완료 전부 + 그 기간이 마감인 완료만 — 캘린더 · 대시보드', async () => {
    assert.deepEqual(await titles('/api/tasks?open=1&from=2030-03-01&to=2030-03-31'), [
      '미완료-기간',
      '미완료-기한없음',
      '미완료-먼',
      '미완료-지난',
      '완료-기간',
    ])
  })

  test('기간만: 그 기간이 마감인 할 일 (완료 포함) — 편집기 옆 달력', async () => {
    assert.deepEqual(await titles('/api/tasks?from=2030-03-01&to=2030-03-31'), ['미완료-기간', '미완료-지난', '완료-기간'])
  })

  test('open=1 + undated=1 + 오늘 이후: 할 일 페이지 진행 중 · 전체 (기한 지난 완료는 빠짐)', async () => {
    assert.deepEqual(await titles('/api/tasks?open=1&undated=1&from=2030-03-05&to=9999-12-31'), [
      '미완료-기간',
      '미완료-기한없음',
      '미완료-먼',
      '미완료-지난',
      '완료-기간',
      '완료-기한없음',
    ])
  })

  test('잘못된 날짜 · 한쪽만 준 기간은 400', async () => {
    expectStatus(await c.get('/api/tasks?from=2030-3-1&to=2030-03-31'), 400)
    expectStatus(await c.get('/api/tasks?open=1&from=2030-03-01'), 400)
  })
})

describe('완료 이력 (할 일 페이지 완료 탭, 더 보기)', () => {
  test('최근 완료 순으로 한 쪽씩, 마지막 항목 기준으로 이어서 보면 빠짐 · 중복 없이 오래된 것까지', async () => {
    // 같은 완료 시각 2개 포함 (id 로 순서 고정)
    for (const [title, at] of [
      ['h1', '2029-01-01T08:00'],
      ['h2', '2029-01-02T08:00'],
      ['h3', '2029-01-02T08:00'],
      ['h4', '2029-01-03T08:00'],
      ['h5', '2029-01-04T08:00'],
    ] as const)
      await add(title, null, true, at)
    const seen: string[] = []
    let cursor = ''
    for (let guard = 0; guard < 20; guard++) {
      const res = await c.get(`/api/tasks?done=1&limit=2${cursor}`)
      expectStatus(res, 200)
      const page = res.body as T[]
      for (let i = 1; i < page.length; i++) assert.ok((page[i - 1].completed_at ?? '') >= (page[i].completed_at ?? ''))
      seen.push(...page.map((t) => t.title))
      if (page.length < 2) break
      const last = page[page.length - 1]
      cursor = `&before=${encodeURIComponent(last.completed_at ?? '')}&beforeId=${encodeURIComponent(last.id)}`
    }
    const all = (await c.get('/api/tasks')).body as T[]
    const doneAll = all.filter((t) => t.done)
    assert.equal(seen.length, doneAll.length, '완료 항목 수와 같음')
    assert.equal(new Set(seen).size, seen.length, '중복 없음')
    // 최근 완료 순: h5 → h4 → (같은 시각 h2 · h3, id 순) → h1
    const at = (t: string) => seen.indexOf(t)
    assert.ok(at('h5') < at('h4') && at('h4') < Math.min(at('h2'), at('h3')) && Math.max(at('h2'), at('h3')) < at('h1'), seen.join(' '))
  })

  test('limit · 커서 검사', async () => {
    expectStatus(await c.get('/api/tasks?done=1&limit=0'), 400)
    expectStatus(await c.get('/api/tasks?done=1&limit=500'), 400)
    expectStatus(await c.get('/api/tasks?done=1&before=2029-01-01T08:00'), 400)
  })
})

describe('연속 달성 (/api/tasks/streak)', () => {
  const s = client('streak')
  const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
  const streak = async (today: string) => {
    const res = await s.get(`/api/tasks/streak?today=${today}`)
    expectStatus(res, 200)
    return res.body as { count: number; doneToday: boolean }
  }

  before(async () => {
    // 2030-06-30 까지 70일 연속 완료 (묶음 31일보다 길게) + 그 앞은 하루 비움 + 더 앞에 하나
    const end = '2030-06-30'
    for (let i = 0; i < 70; i++) {
      const day = addDays(end, -i)
      const res = await s.post('/api/tasks', { title: `d${i}`, due_date: day, created_at: `${day}T08:00` })
      expectStatus(await s.patch(`/api/tasks/${res.body.id}`, { done: true, completed_at: `${day}T21:30` }), 200)
    }
    const old = addDays(end, -71)
    const res = await s.post('/api/tasks', { title: 'old', due_date: old, created_at: `${old}T08:00` })
    expectStatus(await s.patch(`/api/tasks/${res.body.id}`, { done: true, completed_at: `${old}T09:00` }), 200)
  })

  test('70일 연속이 임의 기간(묶음 31일)에서 잘리지 않음', async () => {
    assert.deepEqual(await streak('2030-06-30'), { count: 70, doneToday: true })
  })

  test('오늘 아직 없으면 어제까지 기준', async () => {
    assert.deepEqual(await streak('2030-07-01'), { count: 70, doneToday: false })
  })

  test('어제도 없으면 0', async () => {
    assert.deepEqual(await streak('2030-07-02'), { count: 0, doneToday: false })
  })

  test('중간 날짜 기준 · 하루 빈 날에서 끊김', async () => {
    assert.deepEqual(await streak('2030-05-01'), { count: 70 - 60, doneToday: true })
  })

  test('today 형식 검사', async () => {
    expectStatus(await s.get('/api/tasks/streak'), 400)
    expectStatus(await s.get('/api/tasks/streak?today=2030-7-1'), 400)
  })
})
