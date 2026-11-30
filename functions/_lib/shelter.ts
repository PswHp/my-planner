import { previousWeek, rankTotals } from './week.ts'

/**
 * 게임 속 보호소 기부
 * - 100코인 단위, 기부 가능 코인(일일 접속 보상 · 일일 상자 중복 보상)으로만
 * - 주간(한국 시간 월요일 00:00 시작) 총액 순위, 동점은 공동 순위, 지난주 1~3위는 이번 주 내내 프로필 배지
 * - 공동 목표(GOAL.week 한 주만): 그 주 합계가 target 이상이면 그 주에 기부한 사람 모두에게 reward 액세서리
 */
export const DONATION_UNIT = 100

/** 첫 주 공동 목표 — 출시 주가 바뀌면 week(그 주 월요일)만 고치면 됩니다 */
export const GOAL = { week: '2026-11-30', target: 10_000, reward: 'blue_tag_collar' }

/** 이번 설정의 공동 목표 주 (테스트 서버는 SHELTER_GOAL_WEEK 로 이번 주를 넣음) */
export const goalWeek = (env: { SHELTER_GOAL_WEEK?: string }) => env.SHELTER_GOAL_WEEK || GOAL.week

/** 랭킹에 보이는 이름 — 개인정보 보호를 위해 첫 글자만 (예: '김**') */
export function maskName(name: string | null, email: string): string {
  const base = (name?.trim() || email.split('@')[0]).normalize()
  const chars = [...base]
  return chars[0] + '*'.repeat(Math.max(1, Math.min(chars.length - 1, 4)))
}

export interface WeekRow {
  user_id: string
  name: string | null
  email: string
  total: number
}

export const weekTotalsQuery = (db: D1Database, week: string) =>
  db
    .prepare(
      `SELECT d.user_id, u.name, u.email, SUM(d.amount) AS total
         FROM donations d JOIN users u ON u.id = d.user_id
        WHERE d.week = ? GROUP BY d.user_id`,
    )
    .bind(week)

/** 지난주 순위로 정하는 이번 주 배지 (1~3위, 공동 순위 포함) */
export function badgeFrom(prevWeekRows: WeekRow[], uid: string): 1 | 2 | 3 | null {
  const me = rankTotals(prevWeekRows).find((r) => r.user_id === uid)
  return me && me.rank <= 3 ? (me.rank as 1 | 2 | 3) : null
}

export const badgeQuery = (db: D1Database, week: string) => weekTotalsQuery(db, previousWeek(week))
