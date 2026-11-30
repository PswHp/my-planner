import { randomToken } from '../../_lib/auth'
import type { Handler } from '../../_lib/env'
import { COIN_BOX_PRICE, diamondsFor, drawCoinBoxes, resolvePicks, type DrawCount } from '../../_lib/gacha'
import { HttpError, json, readJson } from '../../_lib/http'
import {
  addCoins,
  balanceQuery,
  conflict,
  createOp,
  grantStatements,
  loadOwned,
  OP_EXISTS,
  spendCoins,
  type Balance,
} from '../../_lib/shop'

/**
 * POST /api/shop/draw { count: 1 | 10 } — 코인 상자 뽑기 (1회 500코인, 10회 4,500코인)
 * - 기부에 쓸 수 없는 코인부터 사용 · 중복 보상 코인은 기부 불가
 * - SSR 동물 선택 누적 횟수(pity)에 count 만큼 더함
 * - 코인이 부족하면 409 { shortfall, diamondsNeeded }
 */
export const onRequestPost: Handler = async ({ env, request, data }) => {
  const body = await readJson(request)
  if (body.count !== 1 && body.count !== 10) throw new HttpError(400, 'count: 1 또는 10이어야 합니다.')
  const count = body.count as DrawCount
  const cost = COIN_BOX_PRICE[count]
  const db = env.DB
  const uid = data.user.id
  const opId = randomToken(16)

  const results = resolvePicks(drawCoinBoxes(count), await loadOwned(db, uid), 'coin')
  const dup = results.reduce((s, r) => s + r.coins, 0)

  const out = await db.batch([
    createOp(db, opId, uid, 'coin_box', 'u.coins >= ?1', [cost]),
    ...spendCoins(db, opId, uid, 'coin_box', cost),
    db.prepare(`UPDATE users SET pity = pity + ?3 WHERE id = ?2 AND ${OP_EXISTS(1)}`).bind(opId, uid, count),
    ...grantStatements(db, opId, uid, 'coin_box', results),
    ...addCoins(db, opId, uid, 'coin_box_dup', dup, false),
    balanceQuery(db, opId, uid),
  ])
  const balance = out[out.length - 1].results[0] as Balance
  if (!balance.ok) {
    const shortfall = cost - balance.coins
    return conflict(`코인이 ${shortfall.toLocaleString()}개 부족해요.`, { shortfall, diamondsNeeded: diamondsFor(shortfall), balance })
  }
  return json({ results, dupCoins: dup, balance })
}
