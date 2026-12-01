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

/* ---------------------------------------------------------------------------
   끝난 주의 순위 저장 · 재사용 (migrations/0014)
   - 끝난 주에는 기부가 더 생기지 않으므로 처음 조회할 때 한 번만 계산
   - RANK()는 rankTotals 와 같은 공동 순위 (1, 1, 3). 탈퇴한 사용자는 users 에 없으므로 빠짐
   - 탈퇴(DELETE /api/me) · DB 복구 후 다시 지우기(scripts/restore-guard.ts)는 INVALIDATE 로 비움 → 다음 조회 때 다시 계산
--------------------------------------------------------------------------- */
export const RANK_WEEK_SQL = [
  `INSERT OR IGNORE INTO shelter_week_ranks (week, user_id, total, rank)
   SELECT ?1, user_id, total, RANK() OVER (ORDER BY total DESC)
     FROM (SELECT d.user_id, SUM(d.amount) AS total
             FROM donations d JOIN users u ON u.id = d.user_id
            WHERE d.week = ?1 GROUP BY d.user_id)
    WHERE NOT EXISTS (SELECT 1 FROM shelter_ranked_weeks WHERE week = ?1)`,
  'INSERT OR IGNORE INTO shelter_ranked_weeks (week) VALUES (?1)',
]
export const INVALIDATE_WEEK_RANKS_SQL = ['DELETE FROM shelter_week_ranks', 'DELETE FROM shelter_ranked_weeks']
const MY_RANK_SQL = 'SELECT rank FROM shelter_week_ranks WHERE week = ? AND user_id = ?'
const TOP3_SQL = `SELECT r.user_id, r.total, r.rank, u.name, u.email
     FROM shelter_week_ranks r JOIN users u ON u.id = r.user_id
    WHERE r.week = ? AND r.rank <= 3 ORDER BY r.rank, r.user_id`

export const isWeekRankedQuery = (db: D1Database, week: string) =>
  db.prepare('SELECT 1 FROM shelter_ranked_weeks WHERE week = ?').bind(week)
export const myWeekRankQuery = (db: D1Database, week: string, uid: string) => db.prepare(MY_RANK_SQL).bind(week, uid)
export const top3Query = (db: D1Database, week: string) => db.prepare(TOP3_SQL).bind(week)
export const rankWeek = (db: D1Database, week: string) => RANK_WEEK_SQL.map((s) => db.prepare(s).bind(week))
export const invalidateWeekRanks = (db: D1Database) => INVALIDATE_WEEK_RANKS_SQL.map((s) => db.prepare(s))

/** 저장된 내 순위 → 배지 (1~3위만) */
export const badgeOfRank = (row: { rank: number } | undefined | null): 1 | 2 | 3 | null =>
  row && row.rank <= 3 ? (row.rank as 1 | 2 | 3) : null
