import { animalsQuery, ownedAnimalIds } from '../_lib/animals'
import type { Handler } from '../_lib/env'
import { outfitsQuery, toOutfits } from '../_lib/equips'
import { HttpError, json, readJson } from '../_lib/http'
import { canWear, findAccessory, SLOTS, type Slot } from '../_lib/rewards'

/**
 * PUT /api/equips { animal, slot, accessory } — 동물의 한 부위에 액세서리 착용 / 벗기기(accessory: null)
 * 부위마다 하나씩이라 같은 부위의 다른 액세서리는 자동으로 바뀝니다. 응답: 모든 동물의 착용 상태
 * 조건: 가진 동물 · 갖고 있는 액세서리 · 그 액세서리의 부위 · 그 동물이 착용 가능(전용 액세서리)
 */
export const onRequestPut: Handler = async ({ env, request, data }) => {
  const body = await readJson(request)
  const uid = data.user.id
  const { results: animalRows } = await animalsQuery(env.DB, uid).all<{ animal_id: string }>()
  if (typeof body.animal !== 'string' || !ownedAnimalIds(animalRows).includes(body.animal)) {
    throw new HttpError(400, 'animal: 고를 수 없는 데일루미입니다.')
  }
  if (typeof body.slot !== 'string' || !SLOTS.includes(body.slot as Slot)) throw new HttpError(400, 'slot: 알 수 없는 부위입니다.')

  if (body.accessory === null) {
    await env.DB.prepare('DELETE FROM user_equips WHERE user_id = ? AND animal = ? AND slot = ?').bind(uid, body.animal, body.slot).run()
  } else {
    const acc = typeof body.accessory === 'string' ? findAccessory(body.accessory) : undefined
    if (!acc) throw new HttpError(400, 'accessory: 알 수 없는 액세서리입니다.')
    if (acc.slot !== body.slot) throw new HttpError(400, 'accessory: 이 부위에 착용할 수 없는 액세서리입니다.')
    if (!canWear(acc, body.animal)) throw new HttpError(400, 'accessory: 이 데일루미는 착용할 수 없는 액세서리입니다.')
    // 갖고 있을 때만 저장 (확인과 저장을 한 문장으로)
    const r = await env.DB.prepare(
      `INSERT INTO user_equips (user_id, animal, slot, accessory_id)
       SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM user_accessories WHERE user_id = ?1 AND accessory_id = ?4)
       ON CONFLICT (user_id, animal, slot) DO UPDATE SET accessory_id = excluded.accessory_id`,
    )
      .bind(uid, body.animal, body.slot, acc.id)
      .run()
    if (r.meta.changes === 0) throw new HttpError(400, 'accessory: 아직 갖고 있지 않은 액세서리입니다.')
  }

  const { results } = await outfitsQuery(env.DB, uid).all<{ animal: string; accessory_id: string }>()
  return json({ outfits: toOutfits(results) })
}
