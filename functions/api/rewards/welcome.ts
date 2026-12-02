import { randomToken } from '../../_lib/auth'
import type { Handler } from '../../_lib/env'
import { WELCOME_COINS } from '../../_lib/gacha'
import { json } from '../../_lib/http'
import { addCoins, balanceQuery, createOp, type Balance } from '../../_lib/shop'

/**
 * POST /api/rewards/welcome — 첫 가입 환영 코인 5000개 (계정당 1회, 기부 불가)
 * 한 트랜잭션(D1 batch): 아직 안 받았을 때만 op 행 생성 → 받음 표시 → 그 op가 있을 때만 코인 지급
 * 여러 번 · 동시에 요청해도 한 번만 지급되고, 이미 받았으면 granted: false 와 현재 잔액을 돌려줍니다.
 */
export const onRequestPost: Handler = async ({ env, data }) => {
  const db = env.DB
  const uid = data.user.id
  const opId = randomToken(16)
  const out = await db.batch([
    createOp(db, opId, uid, 'welcome', 'u.welcome_claimed = 0'),
    db.prepare('UPDATE users SET welcome_claimed = 1 WHERE id = ?').bind(uid),
    ...addCoins(db, opId, uid, 'welcome', WELCOME_COINS, false),
    balanceQuery(db, opId, uid),
  ])
  const { ok, ...balance } = out[out.length - 1].results[0] as Balance & { ok: number }
  return json({ granted: ok === 1, coins: WELCOME_COINS, balance })
}
