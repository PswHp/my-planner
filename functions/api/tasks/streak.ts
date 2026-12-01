import type { Handler } from '../../_lib/env'
import { json, requireDate } from '../../_lib/http'

/** 한 번에 확인하는 날 수 (연속이 이어지면 다음 묶음을 더 확인 — 기간 제한 없음) */
const CHUNK = 31

const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

/**
 * GET /api/tasks/streak?today=YYYY-MM-DD → { count, doneToday }
 * 연속 달성 — 할 일을 1개 이상 완료한 날(completed_at 날짜)이 며칠 연속인지. 오늘 아직 없으면 어제까지 기준.
 * (대시보드가 예전에 전체 할 일을 받아 계산하던 것과 같은 규칙)
 * 날짜마다 (user_id, completed_at) 인덱스로 1행만 확인하므로, 읽는 행은 '연속 일수 + 한 묶음' 정도
 * today 는 화면(사용자 기기)의 오늘 — completed_at 도 기기 시각으로 저장되므로 같은 기준
 */
export const onRequestGet: Handler = async ({ env, request, data }) => {
  const today = requireDate(new URL(request.url).searchParams.get('today'), 'today')
  const db = env.DB
  const hasDay = (d: string) =>
    db
      .prepare('SELECT EXISTS(SELECT 1 FROM tasks WHERE user_id = ? AND completed_at >= ? AND completed_at < ?) AS ok')
      .bind(data.user.id, d, addDays(d, 1))

  let count = 0
  let doneToday = false
  let offset = 0 // today 에서 며칠 전부터 이번 묶음을 확인하는지
  for (;;) {
    const days = Array.from({ length: CHUNK }, (_, i) => addDays(today, -(offset + i)))
    const results = await db.batch<{ ok: number }>(days.map(hasDay))
    const done = results.map((r) => r.results[0]?.ok === 1)
    let i = 0
    if (offset === 0) {
      doneToday = done[0]
      if (!doneToday) i = 1 // 오늘 아직 없으면 어제부터 셈
    }
    for (; i < done.length && done[i]; i++) count++
    if (i < done.length) break // 끊긴 날을 찾음
    offset += CHUNK
  }
  return json({ count, doneToday })
}
