/** 꾸미기: 대표 동물(GET · PATCH /api/me, 내보내기) · 액세서리 도감(GET /api/accessories) */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { client, dbQuery, expectStatus, request, tokenOf, userIdOf } from './helpers.ts'

const me = client('animals')
const intruder = client('intruder')

const animalOf = async (c = me) => {
  const res = await c.get('/api/me')
  expectStatus(res, 200)
  return (res.body as { animal: string }).animal
}

describe('대표 동물', () => {
  test('처음에는 고양이', async () => {
    assert.equal(await animalOf(), 'cat')
  })

  test('N등급 동물로 바꾸면 저장되고, 다른 사용자에게는 영향 없음', async () => {
    const before = await animalOf(intruder)
    const res = await me.patch('/api/me', { animal: 'penguin' })
    expectStatus(res, 200)
    assert.deepEqual(res.body, { animal: 'penguin' })
    assert.equal(await animalOf(), 'penguin')
    assert.equal(await animalOf(intruder), before)
  })

  test('목록에 없거나 형식이 틀리면 400, 값은 그대로', async () => {
    for (const animal of ['dragon', '', 'PENGUIN', 3, null, undefined]) {
      expectStatus(await me.patch('/api/me', { animal }), 400)
    }
    assert.equal(await animalOf(), 'penguin')
  })

  test('Origin 없이 바꾸기 요청하면 403 (CSRF)', async () => {
    const res = await request('PATCH', '/api/me', { body: { animal: 'fox' }, headers: { cookie: `sid=${tokenOf('animals')}` } })
    expectStatus(res, 403)
    assert.equal(await animalOf(), 'penguin')
  })

  test('내보내기에 대표 동물 포함', async () => {
    const res = await me.get('/api/export')
    expectStatus(res, 200)
    assert.equal((res.body as { animal: string }).animal, 'penguin')
  })
})

describe('액세서리 도감', () => {
  test('처음에는 모은 것 없음, 전체 · 등급별 개수만', async () => {
    const res = await me.get('/api/accessories')
    expectStatus(res, 200)
    const body = res.body as { owned: unknown[]; total: number; byRarity: Record<string, { owned: number; total: number }> }
    assert.deepEqual(body.owned, [])
    assert.equal(body.total, 7)
    assert.deepEqual(body.byRarity, {
      N: { owned: 0, total: 3 },
      R: { owned: 0, total: 2 },
      SR: { owned: 0, total: 1 },
      SSR: { owned: 0, total: 1 },
    })
  })

  test('보상으로 받은 액세서리가 이름 · 등급 · 받은 시각과 함께 나옴', async () => {
    const reward = await me.post('/api/rewards/daily')
    expectStatus(reward, 200)
    const got = (reward.body as { accessory: { id: string; name: string; rarity: string } }).accessory

    const res = await me.get('/api/accessories')
    const body = res.body as { owned: any[]; byRarity: Record<string, { owned: number }> }
    assert.equal(body.owned.length, 1)
    assert.equal(body.owned[0].id, got.id)
    assert.equal(body.owned[0].name, got.name)
    assert.match(body.owned[0].acquired_at, /^\d{4}-\d{2}-\d{2} /)
    assert.equal(body.byRarity[got.rarity].owned, 1)
  })

  test('도감은 내 것만 (다른 사용자의 DB 기록과 같음)', async () => {
    const res = await intruder.get('/api/accessories')
    expectStatus(res, 200)
    const rows = dbQuery<{ accessory_id: string }>(
      `SELECT accessory_id FROM user_accessories WHERE user_id = '${userIdOf('intruder')}' ORDER BY acquired_at`,
    )
    assert.deepEqual(
      (res.body as { owned: { id: string }[] }).owned.map((a) => a.id),
      rows.map((r) => r.accessory_id),
    )
  })
})
