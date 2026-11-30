import type { Handler } from '../_lib/env'
import { json } from '../_lib/http'
import { ACCESSORIES, SLOTS, type Rarity } from '../_lib/rewards'

const RARITIES: Rarity[] = ['N', 'R', 'SR', 'SSR']

/**
 * GET /api/accessories — 꾸미기 창의 액세서리 도감
 *  owned: 모은 액세서리 (이름 · 설명 포함, 받은 순)
 *  total / byRarity / bySlot: 전체 · 등급별 · 부위별 개수 (아직 못 모은 것의 이름은 알려주지 않음)
 */
export const onRequestGet: Handler = async ({ env, data }) => {
  const { results } = await env.DB.prepare('SELECT accessory_id, acquired_at FROM user_accessories WHERE user_id = ? ORDER BY acquired_at')
    .bind(data.user.id)
    .all<{ accessory_id: string; acquired_at: string }>()

  const owned = results.flatMap((r) => {
    const a = ACCESSORIES.find((x) => x.id === r.accessory_id)
    return a ? [{ ...a, acquired_at: r.acquired_at }] : [] // 목록에서 빠진 액세서리는 건너뜀
  })
  const byRarity = Object.fromEntries(
    RARITIES.map((rarity) => [
      rarity,
      { owned: owned.filter((a) => a.rarity === rarity).length, total: ACCESSORIES.filter((a) => a.rarity === rarity).length },
    ]),
  )
  const bySlot = Object.fromEntries(
    SLOTS.map((slot) => [
      slot,
      { owned: owned.filter((a) => a.slot === slot).length, total: ACCESSORIES.filter((a) => a.slot === slot).length },
    ]),
  )
  return json({ owned, total: ACCESSORIES.length, byRarity, bySlot })
}
