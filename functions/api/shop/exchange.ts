import { randomToken } from '../../_lib/auth'
import type { Handler } from '../../_lib/env'
import { COINS_PER_DIAMOND } from '../../_lib/gacha'
import { HttpError, json, readJson } from '../../_lib/http'
import { addCoins, balanceQuery, conflict, createOp, OP_EXISTS, type Balance } from '../../_lib/shop'

/** POST /api/shop/exchange { diamonds } — 다이아 1개 → 10코인 (기부에는 쓸 수 없는 코인) */
export const onRequestPost: Handler = async ({ env, request, data }) => {
  const body = await readJson(request)
  const n = body.diamonds
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 1_000_000)
    throw new HttpError(400, 'diamonds: 1 이상의 정수여야 합니다.')
  const db = env.DB
  const uid = data.user.id
  const opId = randomToken(16)
  const out = await db.batch([
    createOp(db, opId, uid, 'exchange', 'u.diamonds >= ?1', [n]),
    db.prepare(`UPDATE users SET diamonds = diamonds - ?3 WHERE id = ?2 AND ${OP_EXISTS(1)}`).bind(opId, uid, n),
    ...addCoins(db, opId, uid, 'exchange', n * COINS_PER_DIAMOND, false),
    balanceQuery(db, opId, uid),
  ])
  const balance = out[out.length - 1].results[0] as Balance
  if (!balance.ok) return conflict('다이아가 부족해요.', { balance })
  return json({ coins: n * COINS_PER_DIAMOND, balance })
}
