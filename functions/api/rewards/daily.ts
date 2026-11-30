import { randomToken } from '../../_lib/auth'
import type { Handler } from '../../_lib/env'
import { DAILY_LOGIN_COINS } from '../../_lib/gacha'
import { json } from '../../_lib/http'
import { rewardDate } from '../../_lib/rewards'
import { OP_EXISTS } from '../../_lib/shop'

/**
 * POST /api/rewards/daily — 오늘(한국 시간) 첫 접속 보상: 250코인(기부 가능) + 일일 접속 상자 1개
 * 한 트랜잭션(D1 batch): 오늘 기록 추가(이미 있으면 아무 일도 없음) → 이 요청이 만든 기록일 때만 지급
 * 같은 날 여러 번 요청해도 한 번만 지급되고, 응답은 항상 오늘 기록 기준.
 * 상자는 POST /api/rewards/box 로 엽니다.
 */
export const onRequestPost: Handler = async ({ env, data }) => {
  const db = env.DB
  const uid = data.user.id
  const date = rewardDate()
  const claimId = randomToken(16)
  const created = 'EXISTS (SELECT 1 FROM daily_logins WHERE claim_id = ?1)'

  const [, , , , result] = await db.batch([
    db
      .prepare(
        'INSERT INTO daily_logins (user_id, login_date, claim_id, coins) VALUES (?2, ?3, ?1, ?4) ON CONFLICT (user_id, login_date) DO NOTHING',
      )
      .bind(claimId, uid, date, DAILY_LOGIN_COINS),
    // 이 요청이 기록을 만들었을 때만: ops 행(출처 기록 연결용) · 코인 · 상자
    db.prepare(`INSERT INTO ops (id, user_id, kind) SELECT ?1, ?2, 'daily_login' WHERE ${created}`).bind(claimId, uid),
    db
      .prepare(
        `UPDATE users SET coins = coins + ?3, coins_donatable = coins_donatable + ?3, daily_boxes = daily_boxes + 1
          WHERE id = ?2 AND ${OP_EXISTS(1)}`,
      )
      .bind(claimId, uid, DAILY_LOGIN_COINS),
    db
      .prepare(
        `INSERT INTO coin_ledger (user_id, op_id, source, amount, donatable) SELECT ?2, ?1, 'daily_login', ?3, ?3 WHERE ${OP_EXISTS(1)}`,
      )
      .bind(claimId, uid, DAILY_LOGIN_COINS),
    db
      .prepare(
        `SELECT l.claim_id, u.coins, u.coins_donatable AS donatable, u.daily_boxes AS dailyBoxes
           FROM daily_logins l JOIN users u ON u.id = l.user_id WHERE l.user_id = ?1 AND l.login_date = ?2`,
      )
      .bind(uid, date),
  ])
  const row = result.results[0] as { claim_id: string; coins: number; donatable: number; dailyBoxes: number }
  return json({
    date,
    /** 이번 요청 전에 이미 받았으면 true */
    alreadyClaimed: row.claim_id !== claimId,
    coins: DAILY_LOGIN_COINS,
    totalCoins: row.coins,
    donatable: row.donatable,
    dailyBoxes: row.dailyBoxes,
  })
}
