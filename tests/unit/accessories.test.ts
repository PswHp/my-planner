/** 액세서리 목록: 화면(src/lib/accessories.ts)과 서버(functions/_lib/rewards.ts)가 같은지 + 그림 파일 + 겹치는 순서 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { ACCESSORIES, canWear, SLOTS, sortOutfit } from '../../src/lib/accessories.ts'
import { ANIMAL_IMAGE_HEIGHT, ANIMALS } from '../../src/lib/animals.ts'
import { ACCESSORIES as SERVER, canWear as serverCanWear, SLOTS as SERVER_SLOTS } from '../../functions/_lib/rewards.ts'

const ROOT = join(import.meta.dirname, '..', '..')
const pngSize = (file: string) => {
  const b = readFileSync(file)
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
}

describe('액세서리 목록', () => {
  test('화면과 서버의 id · 이름 · 등급 · 부위 · 전용 동물 · 순서가 같음', () => {
    assert.deepEqual(
      ACCESSORIES,
      SERVER.map(({ id, name, rarity, slot, species }) => ({ id, name, rarity, slot, species })),
    )
    assert.deepEqual(SLOTS, SERVER_SLOTS)
    assert.equal(new Set(ACCESSORIES.map((a) => a.id)).size, ACCESSORIES.length, 'id 중복')
  })

  test('전용 동물은 실제 동물 id만', () => {
    const ids = new Set(ANIMALS.map((a) => a.id))
    for (const a of ACCESSORIES) for (const s of a.species ?? []) assert.ok(ids.has(s), `${a.id}: ${s}`)
  })

  test('겹치는 그림은 동물과 같은 크기, 아이콘은 96×96', () => {
    const animal = { w: ANIMALS[0].w, h: ANIMAL_IMAGE_HEIGHT }
    for (const a of ANIMALS) assert.deepEqual(pngSize(join(ROOT, 'public', 'animals', `${a.id}.png`)), animal, a.id)
    for (const a of ACCESSORIES) {
      const overlay = join(ROOT, 'public', 'accessories', `${a.id}.png`)
      const icon = join(ROOT, 'public', 'accessories', 'icons', `${a.id}.png`)
      assert.ok(existsSync(overlay) && existsSync(icon), `${a.id} 그림 없음`)
      assert.deepEqual(pngSize(overlay), animal, `${a.id} 겹침 그림`)
      assert.deepEqual(pngSize(icon), { w: 96, h: 96 }, `${a.id} 아이콘`)
    }
  })

  test('착용 목록은 부위 순서(목 → 가슴 → 얼굴 → 머리)로, 모르는 id는 뺌', () => {
    assert.deepEqual(
      sortOutfit(['flower_clip', 'round_glasses', 'unknown', 'heart_pin', 'scarf']).map((a) => a.id),
      ['scarf', 'heart_pin', 'round_glasses', 'flower_clip'],
    )
    assert.deepEqual(sortOutfit(undefined), [])
  })

  test('범용은 모든 동물, 전용은 그 동물만', () => {
    const common = ACCESSORIES[0]
    for (const a of ANIMALS) assert.ok(canWear(common, a.id))
    const only = { ...common, species: ['cat'] }
    assert.ok(canWear(only, 'cat'))
    assert.ok(!canWear(only, 'dog'))
    assert.ok(serverCanWear({ ...SERVER[0], species: ['cat'] }, 'cat'))
    assert.ok(!serverCanWear({ ...SERVER[0], species: ['cat'] }, 'dog'))
  })
})
