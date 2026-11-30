import type { Handler } from '../../_lib/env'
import { json } from '../../_lib/http'
import { badgeFrom, DONATION_UNIT, GOAL, goalWeek, maskName, weekTotalsQuery, type WeekRow } from '../../_lib/shelter'
import { currentWeek, nextResetAt, previousWeek, rankTotals } from '../../_lib/week'

/**
 * GET /api/shelter — 보호소 기부 화면
 *  이번 주 순위(상위 20명 + 내 순위) · 공동 목표 · 지난주 배지 주인 · 내 기부 가능 코인 · 다음 집계 시각
 *  다른 사용자 이름은 첫 글자만 보여줌
 */
export const onRequestGet: Handler = async ({ env, data }) => {
  const db = env.DB
  const uid = data.user.id
  const week = currentWeek()
  const [thisWeek, lastWeek, me] = await db.batch([
    weekTotalsQuery(db, week),
    weekTotalsQuery(db, previousWeek(week)),
    db.prepare('SELECT coins, coins_donatable AS donatable FROM users WHERE id = ?').bind(uid),
  ])
  const rows = thisWeek.results as unknown as WeekRow[]
  const ranked = rankTotals(rows)
  const view = (r: WeekRow & { rank: number }) => ({ rank: r.rank, name: maskName(r.name, r.email), total: r.total, me: r.user_id === uid })
  const mine = ranked.find((r) => r.user_id === uid)
  const weekTotal = rows.reduce((s, r) => s + r.total, 0)
  const wallet = me.results[0] as { coins: number; donatable: number }

  return json({
    week,
    resetAt: nextResetAt(week),
    unit: DONATION_UNIT,
    donatable: wallet.donatable,
    coins: wallet.coins,
    weekTotal,
    ranking: ranked.slice(0, 20).map(view),
    myRank: mine ? view(mine) : null,
    goal: week === goalWeek(env) ? { target: GOAL.target, total: weekTotal, reached: weekTotal >= GOAL.target, reward: GOAL.reward } : null,
    badges: rankTotals(lastWeek.results as unknown as WeekRow[])
      .filter((r) => r.rank <= 3)
      .map(view),
    myBadge: badgeFrom(lastWeek.results as unknown as WeekRow[], uid),
  })
}
