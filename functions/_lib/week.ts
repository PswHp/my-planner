import { rewardDate } from './rewards.ts'

/**
 * 주 단위 집계 (보호소 기부 랭킹) — 한국 시간 월요일 00:00에 새 주가 시작됩니다.
 * 주는 그 주 월요일 날짜 'YYYY-MM-DD'로 나타냅니다.
 */
const DAY = 86_400_000
const toUtc = (date: string) => Date.parse(`${date}T00:00:00Z`)
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** 날짜(YYYY-MM-DD)가 속한 주의 월요일 */
export function weekOf(date: string): string {
  const ms = toUtc(date)
  const dow = new Date(ms).getUTCDay() // 0 = 일요일
  return fromUtc(ms - ((dow + 6) % 7) * DAY)
}

/** 지금(한국 시간) 주 */
export const currentWeek = (now = new Date()) => weekOf(rewardDate(now))

/** 지난주 */
export const previousWeek = (week: string) => fromUtc(toUtc(week) - 7 * DAY)

/** 다음 집계(다음 주 월요일 00:00 한국 시간)의 UTC 시각 ISO 문자열 */
export const nextResetAt = (week: string) => new Date(toUtc(week) + 7 * DAY - 9 * 3_600_000).toISOString()

/** 동점은 공동 순위 (1, 1, 3, …) — 금액이 큰 순서로 정렬해서 돌려줌 */
export function rankTotals<T extends { total: number }>(rows: T[]): (T & { rank: number })[] {
  const sorted = [...rows].sort((a, b) => b.total - a.total)
  return sorted.map((r, i) => ({ ...r, rank: sorted.findIndex((x) => x.total === r.total) + 1 }))
}
