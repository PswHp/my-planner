import { randomToken } from '../../_lib/auth'
import type { Handler } from '../../_lib/env'
import { PITY_CHOICES, PITY_TARGET, resolvePicks } from '../../_lib/gacha'
import { HttpError, json, readJson } from '../../_lib/http'
import { addCoins, balanceQuery, conflict, createOp, grantStatements, loadOwned, OP_EXISTS, type Balance } from '../../_lib/shop'

/**
 * POST /api/shop/ssr { animal } — 누적 60회 보상: 달빛 고양이 · 별빛 토끼 중 하나를 골라 받기
 * 60회만 빼고 초과분은 남김 (67 → 7). 이미 가진 동물을 고르면 코인 상자 SSR 동물 중복 보상(98코인, 기부 불가)
 */
export const onRequestPost: Handler = async ({ env, request, data }) => {
  const body = await readJson(request)
  if (typeof body.animal !== 'string' || !PITY_CHOICES.includes(body.animal))
    throw new HttpError(400, 'animal: 고를 수 없는 데일루미입니다.')
  const db = env.DB
  const uid = data.user.id
  const opId = randomToken(16)
  const [result] = resolvePicks([{ kind: 'animal', id: body.animal, rarity: 'SSR' }], await loadOwned(db, uid), 'coin')

  const out = await db.batch([
    createOp(db, opId, uid, 'ssr_pick', 'u.pity >= ?1', [PITY_TARGET]),
    db.prepare(`UPDATE users SET pity = pity - ?3 WHERE id = ?2 AND ${OP_EXISTS(1)}`).bind(opId, uid, PITY_TARGET),
    ...grantStatements(db, opId, uid, 'ssr_pick', [result]),
    ...addCoins(db, opId, uid, 'ssr_pick_dup', result.coins, false),
    balanceQuery(db, opId, uid),
  ])
  const balance = out[out.length - 1].results[0] as Balance
  if (!balance.ok) return conflict(`SSR 데일루미 선택은 누적 ${PITY_TARGET}회부터 할 수 있어요.`, { balance })
  return json({ result, balance })
}
