/** 동물별 착용 상태 — { 동물 id: [액세서리 id, ...] } (그리는 순서는 화면에서 부위로 정함) */
export type Outfits = Record<string, string[]>

export const outfitsQuery = (db: D1Database, uid: string) =>
  db.prepare('SELECT animal, accessory_id FROM user_equips WHERE user_id = ? ORDER BY animal, slot').bind(uid)

export function toOutfits(rows: { animal: string; accessory_id: string }[]): Outfits {
  const out: Outfits = {}
  for (const r of rows) (out[r.animal] ??= []).push(r.accessory_id)
  return out
}
