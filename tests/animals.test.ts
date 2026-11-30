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

  test('가진 동물(N등급 기본 제공)로 바꾸면 저장되고, 다른 사용자에게는 영향 없음', async () => {
    const before = await animalOf(intruder)
    const res = await me.patch('/api/me', { animal: 'dog' })
    expectStatus(res, 200)
    assert.deepEqual(res.body, { animal: 'dog' })
    assert.equal(await animalOf(), 'dog')
    assert.equal(await animalOf(intruder), before)
  })

  test('목록에 없거나 형식이 틀리면 400, 값은 그대로', async () => {
    // dragon: 목록에 없음 · cream_cat: 아직 없는 R등급 · fox: N등급이지만 기본 제공이 아니고 아직 없음
    for (const animal of ['dragon', 'cream_cat', 'fox', '', 'DOG', 3, null, undefined]) {
      expectStatus(await me.patch('/api/me', { animal }), 400)
    }
    assert.equal(await animalOf(), 'dog')
  })

  test('여우 · 햄스터 · 펭귄은 처음엔 없고, 얻으면 가진 동물에 들어가고 고를 수 있음', async () => {
    let info = await me.get('/api/me')
    assert.deepEqual(info.body.animals, ['cat', 'dog', 'rabbit', 'bear'])
    dbQuery(`INSERT INTO user_animals (user_id, animal_id) VALUES ('${userIdOf('animals')}', 'fox')`)
    info = await me.get('/api/me')
    assert.deepEqual(info.body.animals, ['cat', 'dog', 'rabbit', 'bear', 'fox'])
    expectStatus(await me.patch('/api/me', { animal: 'fox' }), 200)
    expectStatus(await me.patch('/api/me', { animal: 'dog' }), 200)
  })

  test('Origin 없이 바꾸기 요청하면 403 (CSRF)', async () => {
    const res = await request('PATCH', '/api/me', { body: { animal: 'fox' }, headers: { cookie: `sid=${tokenOf('animals')}` } })
    expectStatus(res, 403)
    assert.equal(await animalOf(), 'dog')
  })

  test('내보내기에 대표 동물 포함', async () => {
    const res = await me.get('/api/export')
    expectStatus(res, 200)
    assert.equal((res.body as { animal: string }).animal, 'dog')
  })
})

describe('액세서리 도감', () => {
  test('처음에는 모은 것 없음, 전체 · 등급별 개수만', async () => {
    const res = await me.get('/api/accessories')
    expectStatus(res, 200)
    const body = res.body as { owned: unknown[]; total: number; byRarity: Record<string, { owned: number; total: number }> }
    assert.deepEqual(body.owned, [])
    assert.equal(body.total, 13)
    assert.deepEqual(body.byRarity, {
      N: { owned: 0, total: 4 },
      R: { owned: 0, total: 4 },
      SR: { owned: 0, total: 3 },
      SSR: { owned: 0, total: 2 },
    })
    assert.deepEqual((res.body as { bySlot: unknown }).bySlot, {
      body: { owned: 0, total: 1 },
      neck: { owned: 0, total: 3 },
      chest: { owned: 0, total: 3 },
      face: { owned: 0, total: 3 },
      head: { owned: 0, total: 3 },
    })
  })

  test('보상으로 받은 액세서리가 이름 · 등급 · 받은 시각과 함께 나옴', async () => {
    expectStatus(await me.post('/api/rewards/daily'), 200)
    const reward = await me.post('/api/rewards/box')
    expectStatus(reward, 200)
    const got = (reward.body as { result: { id: string; name: string; rarity: string } }).result

    const res = await me.get('/api/accessories')
    const body = res.body as { owned: any[]; byRarity: Record<string, { owned: number }> }
    assert.equal(body.owned.length, 1)
    assert.equal(body.owned[0].id, got.id)
    assert.equal(body.owned[0].name, got.name)
    assert.match(body.owned[0].acquired_at, /^\d{4}-\d{2}-\d{2} /)
    assert.equal(body.byRarity[got.rarity].owned, 1)
  })

  // intruder는 다른 테스트 파일이 로그아웃시키므로, 로그아웃되지 않는 bystander로 확인
  test('도감은 내 것만 (다른 사용자의 DB 기록과 같음)', async () => {
    const res = await client('bystander').get('/api/accessories')
    expectStatus(res, 200)
    const rows = dbQuery<{ accessory_id: string }>(
      `SELECT accessory_id FROM user_accessories WHERE user_id = '${userIdOf('bystander')}' ORDER BY acquired_at`,
    )
    assert.deepEqual(
      (res.body as { owned: { id: string }[] }).owned.map((a) => a.id),
      rows.map((r) => r.accessory_id),
    )
  })
})

describe('액세서리 착용 (PUT /api/equips)', () => {
  const put = (animal: unknown, slot: unknown, accessory: unknown) => me.put('/api/equips', { animal, slot, accessory })
  const outfits = async () => ((await me.get('/api/me')).body as { outfits: Record<string, string[]> }).outfits

  test('준비: 안경 2개 · 나비넥타이를 갖고 있게 함', () => {
    dbQuery(
      `INSERT OR IGNORE INTO user_accessories (user_id, accessory_id) VALUES
         ('${userIdOf('animals')}', 'round_glasses'), ('${userIdOf('animals')}', 'sunglasses'), ('${userIdOf('animals')}', 'bow_tie')`,
    )
  })

  test('처음에는 아무것도 착용하지 않음', async () => {
    assert.deepEqual(await outfits(), {})
  })

  test('부위에 착용하면 저장되고, 같은 부위의 다른 액세서리는 바뀜', async () => {
    let res = await put('dog', 'face', 'round_glasses')
    expectStatus(res, 200)
    assert.deepEqual(res.body, { outfits: { dog: ['round_glasses'] } })

    res = await put('dog', 'face', 'sunglasses')
    assert.deepEqual(res.body, { outfits: { dog: ['sunglasses'] } })

    res = await put('dog', 'neck', 'bow_tie')
    assert.deepEqual((res.body as { outfits: Record<string, string[]> }).outfits.dog.sort(), ['bow_tie', 'sunglasses'])
  })

  test('동물마다 따로 저장', async () => {
    expectStatus(await put('cat', 'face', 'round_glasses'), 200)
    const o = await outfits()
    assert.deepEqual(o.cat, ['round_glasses'])
    assert.deepEqual(o.dog.sort(), ['bow_tie', 'sunglasses'])
  })

  test('벗기 (accessory: null) — 착용하지 않은 부위를 벗겨도 괜찮음', async () => {
    expectStatus(await put('dog', 'face', null), 200)
    expectStatus(await put('dog', 'head', null), 200)
    const o = await outfits()
    assert.deepEqual(o.dog, ['bow_tie'])
    assert.deepEqual(o.cat, ['round_glasses'])
  })

  test('잘못된 요청은 400, 착용 상태는 그대로', async () => {
    const owned = new Set(
      dbQuery<{ accessory_id: string }>(`SELECT accessory_id FROM user_accessories WHERE user_id = '${userIdOf('animals')}'`).map(
        (r) => r.accessory_id,
      ),
    )
    const notOwned = [
      'flower_clip',
      'heart_pin',
      'leaf_pin',
      'star_pin',
      'bandana',
      'scarf',
      'square_glasses',
      'mint_hat',
      'berry_beret',
    ].find((id) => !owned.has(id))!
    const slotOf: Record<string, string> = {
      flower_clip: 'head',
      heart_pin: 'chest',
      leaf_pin: 'chest',
      star_pin: 'chest',
      bandana: 'neck',
      scarf: 'neck',
      square_glasses: 'face',
      mint_hat: 'head',
      berry_beret: 'head',
    }

    expectStatus(await put('dog', slotOf[notOwned], notOwned), 400) // 갖고 있지 않음
    expectStatus(await put('dog', 'face', 'bow_tie'), 400) // 부위가 다름
    expectStatus(await put('dog', 'face', 'crown_gold'), 400) // 목록에 없음
    expectStatus(await put('dragon', 'face', 'round_glasses'), 400) // 고를 수 없는 동물
    expectStatus(await put('dog', 'tail', 'round_glasses'), 400) // 없는 부위
    expectStatus(await put('dog', 'face', 3), 400)
    assert.deepEqual((await outfits()).dog, ['bow_tie'])
  })

  test('착용 기록은 이 사용자 것만 생김 · Origin 없으면 403', async () => {
    const others = dbQuery<{ n: number }>(`SELECT COUNT(*) AS n FROM user_equips WHERE user_id <> '${userIdOf('animals')}'`)
    assert.equal(others[0].n, 0)
    const res = await request('PUT', '/api/equips', {
      body: { animal: 'cat', slot: 'neck', accessory: 'bow_tie' },
      headers: { cookie: `sid=${tokenOf('animals')}` },
    })
    expectStatus(res, 403)
  })

  test('내보내기에 착용 상태 포함', async () => {
    const res = await me.get('/api/export')
    const equips = (res.body as { equips: { animal: string; slot: string; accessory_id: string }[] }).equips
    assert.deepEqual(equips, [
      { animal: 'cat', slot: 'face', accessory_id: 'round_glasses' },
      { animal: 'dog', slot: 'neck', accessory_id: 'bow_tie' },
    ])
  })
})
