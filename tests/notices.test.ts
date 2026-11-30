/** 상단 바 알림: 오늘 일정 요약 · 오늘 마감 할 일 · 접속 보상 미수령 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { client, expectStatus } from './helpers.ts'

const me = client('notices')
const intruder = client('intruder')
const DAY = '2032-05-10'

async function noticesOn(c = me, date = DAY) {
  const res = await c.get(`/api/notices?date=${date}`)
  expectStatus(res, 200)
  return res.body as { date: string; notices: any[] }
}

const event = (body: Record<string, unknown>) =>
  me.post('/api/events', { all_day: false, color: 'blue', description: '', ...body }).then((r) => expectStatus(r, 201))

describe('GET /api/notices', () => {
  test('아무것도 없으면 접속 보상 알림만', async () => {
    const r = await noticesOn()
    assert.equal(r.date, DAY)
    assert.deepEqual(r.notices, [{ id: `reward:${DAY}`, kind: 'reward' }])
  })

  test('오늘 일정: 걸쳐 있는 일정까지 세고, 첫 일정은 오늘 시작하는 시간 일정', async () => {
    await event({ title: '여행', start_at: '2032-05-09T00:00', end_at: '2032-05-11T23:59', all_day: true })
    await event({ title: '어제부터 이어짐', start_at: '2032-05-09T22:00', end_at: `${DAY}T01:00` })
    await event({ title: '점심', start_at: `${DAY}T12:00`, end_at: `${DAY}T13:00` })
    await event({ title: '아침 회의', start_at: `${DAY}T09:30`, end_at: `${DAY}T10:00` })
    await event({ title: '다음 날', start_at: '2032-05-11T09:00', end_at: '2032-05-11T10:00' })

    const n = (await noticesOn()).notices.find((x) => x.kind === 'events')
    assert.deepEqual(n, { id: `events:${DAY}`, kind: 'events', count: 4, first: { title: '아침 회의', time: '09:30' } })
  })

  test('종일 일정만 있으면 first 는 null', async () => {
    await event({ title: '휴가', start_at: '2032-06-01T00:00', end_at: '2032-06-01T23:59', all_day: true })
    const n = (await noticesOn(me, '2032-06-01')).notices.find((x) => x.kind === 'events')
    assert.equal(n.count, 1)
    assert.equal(n.first, null)
  })

  test('오늘 마감 할 일: 미완료만 세고, 다 끝내면 알림이 사라짐', async () => {
    const make = async (title: string, due_date: string) => {
      const res = await me.post('/api/tasks', { title, due_date, created_at: '2032-05-01T09:00' })
      expectStatus(res, 201)
      return (res.body as { id: string }).id
    }
    const a = await make('보고서', DAY)
    const b = await make('메일', DAY)
    await make('다음 주', '2032-05-17')

    assert.deepEqual(
      (await noticesOn()).notices.find((x) => x.kind === 'tasks'),
      { id: `tasks:${DAY}`, kind: 'tasks', count: 2 },
    )
    expectStatus(await me.patch(`/api/tasks/${a}`, { done: true, completed_at: `${DAY}T18:00` }), 200)
    assert.equal((await noticesOn()).notices.find((x) => x.kind === 'tasks').count, 1)
    expectStatus(await me.patch(`/api/tasks/${b}`, { done: true, completed_at: `${DAY}T18:00` }), 200)
    assert.equal(
      (await noticesOn()).notices.find((x) => x.kind === 'tasks'),
      undefined,
    )
  })

  test('날짜를 생략하면 오늘(서울) 기준, 보상을 받으면 보상 알림이 사라짐', async () => {
    const before = await me.get('/api/notices')
    expectStatus(before, 200)
    const today = (before.body as { date: string }).date
    assert.match(today, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok((before.body as any).notices.some((x: any) => x.id === `reward:${today}`))

    expectStatus(await me.post('/api/rewards/daily'), 200)
    const after = await me.get('/api/notices')
    assert.ok(!(after.body as any).notices.some((x: any) => x.kind === 'reward'))
  })

  test('다른 사용자의 일정 · 할 일은 세지 않음', async () => {
    const r = await noticesOn(intruder)
    assert.ok(!r.notices.some((x) => x.kind === 'events' || x.kind === 'tasks'))
  })

  test('잘못된 날짜는 400', async () => {
    expectStatus(await me.get('/api/notices?date=2032-5-10'), 400)
    expectStatus(await me.get('/api/notices?date='), 400)
  })
})
