import { randomToken } from '../../_lib/auth'
import type { Handler } from '../../_lib/env'
import { HttpError, json, readJson } from '../../_lib/http'
import { DONATION_UNIT, GOAL, goalWeek } from '../../_lib/shelter'
import { balanceQuery, conflict, createOp, ledger, OP_EXISTS, type Balance } from '../../_lib/shop'
import { currentWeek } from '../../_lib/week'

/**
 * POST /api/shelter/donate { amount } — 100코인 단위 기부 (기부 가능 코인에서만)
 * 공동 목표 주에 합계가 목표를 넘으면 그 주 기부자 모두에게 보상 액세서리 (이미 있으면 그대로)
 */
export const onRequestPost: Handler = async ({ env, request, data }) => {
  const body = await readJson(request)
  const amount = body.amount
  if (
    typeof amount !== 'number' ||
    !Number.isInteger(amount) ||
    amount < DONATION_UNIT ||
    amount % DONATION_UNIT !== 0 ||
    amount > 10_000_000
  ) {
    throw new HttpError(400, `amount: ${DONATION_UNIT}코인 단위로 기부할 수 있어요.`)
  }
  const db = env.DB
  const uid = data.user.id
  const week = currentWeek()
  const opId = randomToken(16)

  const goalStmts =
    week === goalWeek(env)
      ? [
          db
            .prepare(
              `INSERT OR IGNORE INTO user_accessories (user_id, accessory_id)
               SELECT DISTINCT user_id, ?3 FROM donations
                WHERE week = ?2 AND ${OP_EXISTS(1)} AND (SELECT SUM(amount) FROM donations WHERE week = ?2) >= ?4`,
            )
            .bind(opId, week, GOAL.reward, GOAL.target),
        ]
      : []

  const out = await db.batch([
    createOp(db, opId, uid, 'donation', 'u.coins_donatable >= ?1 AND u.coins >= ?1', [amount]),
    db
      .prepare(`UPDATE users SET coins = coins - ?3, coins_donatable = coins_donatable - ?3 WHERE id = ?2 AND ${OP_EXISTS(1)}`)
      .bind(opId, uid, amount),
    ledger(db, opId, uid, 'donation', -amount, -amount),
    db
      .prepare(`INSERT INTO donations (user_id, op_id, week, amount) SELECT ?2, ?1, ?3, ?4 WHERE ${OP_EXISTS(1)}`)
      .bind(opId, uid, week, amount),
    ...goalStmts,
    balanceQuery(db, opId, uid),
  ])
  const balance = out[out.length - 1].results[0] as Balance
  if (!balance.ok) return conflict('기부할 수 있는 코인이 부족해요.', { balance })
  return json({ amount, week, balance })
}
