/** 동물 목록: 화면(src/lib/animals.ts)과 서버(functions/_lib/animals.ts)가 같은지 + 그림 파일 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { ANIMAL_IMAGE_HEIGHT, ANIMALS, DEFAULT_ANIMAL, findAnimal } from '../../src/lib/animals.ts'
import { ANIMALS as SERVER_ANIMALS, canSelectAnimal, DEFAULT_ANIMAL as SERVER_DEFAULT } from '../../functions/_lib/animals.ts'

const ROOT = join(import.meta.dirname, '..', '..')

/** PNG 헤더에서 가로 · 세로 읽기 */
function pngSize(file: string) {
  const b = readFileSync(file)
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
}

describe('동물 목록', () => {
  test('화면과 서버의 id · 등급 · 순서 · 기본 동물이 같음', () => {
    assert.deepEqual(
      ANIMALS.map(({ id, rarity }) => ({ id, rarity })),
      SERVER_ANIMALS,
    )
    assert.equal(DEFAULT_ANIMAL, SERVER_DEFAULT)
    assert.equal(new Set(ANIMALS.map((a) => a.id)).size, ANIMALS.length, 'id 중복')
  })

  test('그림 파일이 있고, 적어 둔 크기(w × 256)와 같음', () => {
    for (const a of ANIMALS) {
      const file = join(ROOT, 'public', 'animals', `${a.id}.png`)
      assert.ok(existsSync(file), `${a.id}.png 없음`)
      assert.deepEqual(pngSize(file), { w: a.w, h: ANIMAL_IMAGE_HEIGHT }, a.id)
    }
  })

  test('모르는 id는 기본 동물로', () => {
    assert.equal(findAnimal('dragon').id, DEFAULT_ANIMAL)
    assert.equal(findAnimal(undefined).id, DEFAULT_ANIMAL)
    assert.equal(findAnimal('fox').name, '여우')
  })

  test('고를 수 있는 동물: 목록에 있는 N등급만', () => {
    for (const a of SERVER_ANIMALS) assert.equal(canSelectAnimal(a.id), a.rarity === 'N')
    for (const bad of ['dragon', '', null, 1, {}, 'CAT']) assert.equal(canSelectAnimal(bad), false)
  })
})
