import { randomToken } from '../../_lib/auth'
import type { Handler } from '../../_lib/env'
import { drawDailyBox, resolvePicks } from '../../_lib/gacha'
import { json } from '../../_lib/http'
import { findAccessory } from '../../_lib/rewards'
import { addCoins, balanceQuery, conflict, createOp, grantStatements, loadOwned, OP_EXISTS, type Balance } from '../../_lib/shop'

/**
 * POST /api/rewards/box — 일일 접속 상자 1개 열기 → 액세서리 1개 (N 78% · R 18% · SR 3.6% · SSR 0.4%)
 * 이미 가진 액세서리면 중복 보상 코인 (기부 가능)
 */
export const onRequestPost: Handler = async ({ env, data }) => {
  const db = env.DB
  const uid = data.user.id
  const opId = randomToken(16)
  const [result] = resolvePicks([drawDailyBox()], await loadOwned(db, uid), 'daily')

  const out = await db.batch([
    createOp(db, opId, uid, 'daily_box', 'u.daily_boxes > 0'),
    db.prepare(`UPDATE users SET daily_boxes = daily_boxes - 1 WHERE id = ?2 AND ${OP_EXISTS(1)}`).bind(opId, uid),
    ...grantStatements(db, opId, uid, 'daily_box', [result]),
    ...addCoins(db, opId, uid, 'daily_box_dup', result.coins, true),
    balanceQuery(db, opId, uid),
  ])
  const balance = out[out.length - 1].results[0] as Balance
  if (!balance.ok) return conflict('열 수 있는 일일 상자가 없어요.')
  const a = findAccessory(result.id)!
  return json({ result: { ...result, name: a.name, description: a.description }, balance })
}
