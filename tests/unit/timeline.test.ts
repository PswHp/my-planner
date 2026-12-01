/** 타임 블록 화면에서 겹치는 항목을 나란히 놓는 계산 (src/lib/timeline.ts) */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent, TimeBlock } from '../../src/lib/api.ts'
import { categorySummary, dayTimedEvents, defaultBlockStart, dragToRange, layoutBlocks, snapMin } from '../../src/lib/timeline.ts'

const b = (id: string, start_min: number, end_min: number) => ({ id, start_min, end_min })
const view = (items: ReturnType<typeof layoutBlocks<ReturnType<typeof b>>>) => items.map((x) => `${x.block.id}:${x.lane}/${x.lanes}`)

test('겹치지 않으면 모두 한 줄 (끝 = 다음 시작이어도 겹치지 않음)', () => {
  assert.deepEqual(view(layoutBlocks([b('B', 60, 120), b('A', 0, 60)])), ['A:0/1', 'B:0/1'])
})

test('겹치면 나란히, 빈 자리는 다시 씀', () => {
  // A(0-60) B(30-90) C(60-120) → A·C 는 0번, B 는 1번 자리, 모두 2칸
  assert.deepEqual(view(layoutBlocks([b('C', 60, 120), b('B', 30, 90), b('A', 0, 60)])), ['A:0/2', 'B:1/2', 'C:0/2'])
})

test('겹침 묶음이 끝나면 칸 수를 새로 셈', () => {
  const out = view(layoutBlocks([b('A', 0, 60), b('B', 0, 60), b('C', 0, 30), b('D', 60, 90)]))
  assert.deepEqual(out, ['A:0/3', 'B:1/3', 'C:2/3', 'D:0/1'])
})

test('같은 시각에 시작하면 긴 것이 먼저', () => {
  assert.deepEqual(view(layoutBlocks([b('short', 0, 30), b('long', 0, 120)])), ['long:0/2', 'short:1/2'])
})

test('빈 목록', () => {
  assert.deepEqual(layoutBlocks([]), [])
})

test('snapMin: 15분 칸에 맞추고 0~1440 으로 자름', () => {
  assert.equal(snapMin(0), 0)
  assert.equal(snapMin(7), 0)
  assert.equal(snapMin(8), 15)
  assert.equal(snapMin(52.4), 45)
  assert.equal(snapMin(-30), 0)
  assert.equal(snapMin(1500), 1440)
})

test('dragToRange: 위·아래 어느 쪽으로 끌어도 시작 < 끝', () => {
  assert.deepEqual(dragToRange(540, 600), { start: 540, end: 600 })
  assert.deepEqual(dragToRange(600, 540), { start: 540, end: 600 })
})

test('dragToRange: 거의 안 움직이면(클릭) 1시간, 자정은 넘지 않음', () => {
  assert.deepEqual(dragToRange(540, 540), { start: 540, end: 600 })
  assert.deepEqual(dragToRange(540, 550), { start: 540, end: 600 })
  assert.deepEqual(dragToRange(1410, 1410), { start: 1410, end: 1440 })
  // 정확히 한 칸 끌면 그 한 칸 그대로
  assert.deepEqual(dragToRange(540, 555), { start: 540, end: 555 })
})

test('defaultBlockStart: 오늘은 지금 이후 첫 칸(늦어도 23:00), 다른 날은 09:00', () => {
  assert.equal(defaultBlockStart(true, 13 * 60 + 37), 13 * 60 + 45)
  assert.equal(defaultBlockStart(true, 13 * 60 + 45), 13 * 60 + 45)
  assert.equal(defaultBlockStart(true, 0), 0)
  assert.equal(defaultBlockStart(true, 23 * 60 + 50), 23 * 60)
  assert.equal(defaultBlockStart(false, 13 * 60 + 37), 9 * 60)
})

const ev = (id: string, start_at: string, end_at: string, extra: Partial<CalendarEvent> = {}) =>
  ({ id, title: id, start_at, end_at, all_day: 0, color: 'blue', description: '', ...extra }) as unknown as CalendarEvent

test('dayTimedEvents: 종일 · 블록 연결 일정은 빼고, 날을 넘는 부분은 자르고, 최소 15분', () => {
  const D = '2026-12-01'
  const out = dayTimedEvents(
    [
      ev('a', D + 'T09:30', D + 'T10:00'),
      ev('allday', D + 'T00:00', D + 'T23:59', { all_day: 1 } as Partial<CalendarEvent>),
      ev('linked', D + 'T11:00', D + 'T12:00', { block_category: 'work' } as Partial<CalendarEvent>),
      ev('fromYesterday', '2026-11-30T22:00', D + 'T01:00'),
      ev('toTomorrow', D + 'T23:00', '2026-12-02T02:00'),
      ev('tiny', D + 'T12:00', D + 'T12:05'),
    ],
    D,
  )
  assert.deepEqual(
    out.map((x) => `${x.event.id}:${x.start_min}-${x.end_min}`),
    ['a:570-600', 'fromYesterday:0-60', 'toTomorrow:1380-1440', 'tiny:720-735'],
  )
})

test('categorySummary: 카테고리별 합계, 정해진 순서로, 없는 카테고리는 뺌', () => {
  const blk = (category: string, start_min: number, end_min: number) => ({ category, start_min, end_min }) as TimeBlock
  const out = categorySummary([blk('study', 0, 60), blk('work', 60, 90), blk('study', 120, 135)], ['work', 'study', 'health'])
  assert.deepEqual(out, [
    { category: 'work', minutes: 30 },
    { category: 'study', minutes: 75 },
  ])
  assert.deepEqual(categorySummary([], ['work']), [])
})
