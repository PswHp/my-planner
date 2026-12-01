import type { CalendarEvent, Category, TimeBlock } from './api'

/** 겹치는 항목(블록 · 일정)을 나란히 배치하기 위한 lane 계산 */
export function layoutBlocks<T extends { start_min: number; end_min: number }>(blocks: T[]) {
  const sorted = [...blocks].sort((a, b) => a.start_min - b.start_min || b.end_min - a.end_min)
  const out: { block: T; lane: number; lanes: number }[] = []
  let cluster: typeof out = []
  let clusterEnd = -1
  let laneEnds: number[] = []
  const flush = () => {
    const n = laneEnds.length
    for (const c of cluster) c.lanes = n
    out.push(...cluster)
    cluster = []
    laneEnds = []
  }
  for (const b of sorted) {
    if (b.start_min >= clusterEnd && cluster.length) flush()
    let lane = laneEnds.findIndex((end) => end <= b.start_min)
    if (lane === -1) lane = laneEnds.push(0) - 1
    laneEnds[lane] = b.end_min
    cluster.push({ block: b, lane, lanes: 1 })
    clusterEnd = Math.max(clusterEnd, b.end_min)
  }
  flush()
  return out
}

/* ---------------------------------------------------------------------------
   타임 블록 화면의 시간 계산 (분 단위, 하루 = 0 ~ 1440)
--------------------------------------------------------------------------- */
/** 시간표 칸 단위 (분) */
export const SNAP = 15

/** 포인터 위치(분)를 칸 단위로 맞추고 하루 범위로 자름 */
export const snapMin = (raw: number) => Math.max(0, Math.min(1440, Math.round(raw / SNAP) * SNAP))

/** 드래그한 범위 → 새 블록 시간. 거의 움직이지 않았으면(클릭) 누른 곳부터 1시간 */
export function dragToRange(anchor: number, current: number) {
  let start = Math.min(anchor, current)
  let end = Math.max(anchor, current)
  if (end - start < SNAP) {
    start = anchor
    end = Math.min(1440, start + 60)
  }
  return { start, end }
}

/** 새 블록의 기본 시작 시각: 오늘이면 지금 이후 가장 가까운 칸(늦어도 23:00), 다른 날이면 09:00 */
export const defaultBlockStart = (isToday: boolean, nowMin: number) =>
  isToday ? Math.min(Math.ceil(nowMin / SNAP) * SNAP, 1440 - 60) : 9 * 60

/** 시간표에 함께 보여줄 그날의 일정 (분 단위로 변환, 하루 범위로 자름) */
export interface DayEvent {
  event: CalendarEvent
  start_min: number
  end_min: number
}

// lib/date 의 timeToMin 과 같음 — Node 단위 테스트가 이 파일을 바로 읽도록 런타임 import 없이 둠
const timeToMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/**
 * 그날 시간표에 그릴 일정 — 종일 일정과 타임 블록이 연결된 일정(블록으로 이미 보임)은 빼고,
 * 전날/다음 날로 넘어가는 부분은 0시/24시로 자르며, 아주 짧아도 한 칸(15분)은 차지하게 함
 */
export const dayTimedEvents = (events: CalendarEvent[], date: string): DayEvent[] =>
  events
    .filter((e) => !e.all_day && !e.block_category)
    .map((e) => {
      const start_min = e.start_at.slice(0, 10) < date ? 0 : timeToMin(e.start_at.slice(11))
      const end_min = e.end_at.slice(0, 10) > date ? 1440 : timeToMin(e.end_at.slice(11))
      return { event: e, start_min, end_min: Math.max(end_min, start_min + SNAP) }
    })

/** 카테고리별 합계 시간 (분) — order 순서로, 블록이 있는 카테고리만 */
export function categorySummary(blocks: TimeBlock[], order: readonly Category[]) {
  const m = new Map<Category, number>()
  for (const b of blocks) m.set(b.category, (m.get(b.category) ?? 0) + b.end_min - b.start_min)
  return order.filter((c) => m.has(c)).map((c) => ({ category: c, minutes: m.get(c)! }))
}
