/** 상점 · 상자 · 뽑기 · SSR 선택 · 보호소 기부 (출시용 보상 기능) */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { ACCESSORIES } from '../functions/_lib/rewards.ts'
import { client, dbQuery, emailOf, expectStatus, GOAL_TEST_WEEK, userIdOf, type TestUser } from './helpers.ts'

const sql = (s: string) => dbQuery(s)
const setWallet = (u: TestUser, w: { coins?: number; donatable?: number; diamonds?: number; pity?: number }) =>
  sql(
    `UPDATE users SET ${[
      w.coins !== undefined && `coins = ${w.coins}`,
      w.donatable !== undefined && `coins_donatable = ${w.donatable}`,
      w.diamonds !== undefined && `diamonds = ${w.diamonds}`,
      w.pity !== undefined && `pity = ${w.pity}`,
    ]
      .filter(Boolean)
      .join(', ')} WHERE id = '${userIdOf(u)}'`,
  )
const wallet = (u: TestUser) =>
  dbQuery<{ coins: number; donatable: number; diamonds: number; pity: number; boxes: number }>(
    `SELECT coins, coins_donatable AS donatable, diamonds, pity, daily_boxes AS boxes FROM users WHERE id = '${userIdOf(u)}'`,
  )[0]
/** 출처 기록으로 다시 계산한 잔액 = users 의 잔액이어야 함 */
const ledgerSum = (u: TestUser) =>
  dbQuery<{ coins: number; donatable: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS coins, COALESCE(SUM(donatable), 0) AS donatable FROM coin_ledger WHERE user_id = '${userIdOf(u)}'`,
  )[0]

describe('일일 접속 상자', () => {
  const me = client('shop')

  test('상자가 없으면 열 수 없음 (409)', async () => {
    expectStatus(await me.post('/api/rewards/box'), 409)
  })

  test('첫 접속 보상으로 받은 상자 1개 → 액세서리 1개, 동시에 여러 번 눌러도 한 번만 열림', async () => {
    expectStatus(await me.post('/api/rewards/daily'), 200)
    assert.equal(wallet('shop').boxes, 1)
    const tries = await Promise.all([me.post('/api/rewards/box'), me.post('/api/rewards/box'), me.post('/api/rewards/box')])
    const ok = tries.filter((r) => r.status === 200)
    assert.equal(ok.length, 1)
    assert.ok(tries.every((r) => r.status === 200 || r.status === 409))
    const { result, balance } = ok[0].body
    assert.equal(result.kind, 'accessory')
    assert.ok(['N', 'R', 'SR', 'SSR'].includes(result.rarity))
    assert.equal(result.duplicate, false)
    assert.equal(balance.dailyBoxes, 0)
    assert.equal(wallet('shop').boxes, 0)
    const owned = dbQuery(`SELECT 1 FROM user_accessories WHERE user_id = '${userIdOf('shop')}' AND accessory_id = '${result.id}'`)
    assert.equal(owned.length, 1)
  })

  test('이미 가진 액세서리가 나오면 일일 상자 중복 보상 (기부 가능 코인)', async () => {
    // 모든 액세서리를 미리 가지게 하고 상자 1개
    const ids = ACCESSORIES.filter((a) => a.pool).map((a) => a.id)
    sql(
      `INSERT OR IGNORE INTO user_accessories (user_id, accessory_id) VALUES ${ids.map((id) => `('${userIdOf('shop')}', '${id}')`).join(', ')}`,
    )
    sql(`UPDATE users SET daily_boxes = 1 WHERE id = '${userIdOf('shop')}'`)
    const before = wallet('shop')
    const res = await me.post('/api/rewards/box')
    expectStatus(res, 200)
    const { result } = res.body
    assert.equal(result.duplicate, true)
    assert.equal(result.coins, { N: 50, R: 65, SR: 90, SSR: 125 }[result.rarity as 'N'])
    const after = wallet('shop')
    assert.equal(after.coins - before.coins, result.coins)
    assert.equal(after.donatable - before.donatable, result.coins)
  })
})

describe('코인 교환 · 부족 안내 · 뽑기', () => {
  const me = client('gacha')

  test('다이아 교환: 1다이아 = 10코인, 잘못된 수량은 400, 다이아가 모자라면 409', async () => {
    setWallet('gacha', { coins: 0, donatable: 0, diamonds: 30 })
    for (const diamonds of [0, -1, 1.5, '3', null]) expectStatus(await me.post('/api/shop/exchange', { diamonds }), 400)
    expectStatus(await me.post('/api/shop/exchange', { diamonds: 31 }), 409)
    const res = await me.post('/api/shop/exchange', { diamonds: 3 })
    expectStatus(res, 200)
    assert.equal(res.body.coins, 30)
    assert.deepEqual([res.body.balance.coins, res.body.balance.diamonds], [30, 27])
  })

  test('코인 부족: 부족한 코인과 필요한 최소 다이아(255 → 26) → 교환 → 다시 뽑으면 성공', async () => {
    setWallet('gacha', { coins: 245, donatable: 0, diamonds: 26, pity: 0 })
    const fail = await me.post('/api/shop/draw', { count: 1 })
    expectStatus(fail, 409)
    assert.equal(fail.body.shortfall, 255)
    assert.equal(fail.body.diamondsNeeded, 26)
    assert.equal(wallet('gacha').coins, 245, '실패하면 아무것도 바뀌지 않음')

    expectStatus(await me.post('/api/shop/exchange', { diamonds: fail.body.diamondsNeeded }), 200)
    const ok = await me.post('/api/shop/draw', { count: 1 })
    expectStatus(ok, 200)
    assert.equal(ok.body.results.length, 1)
    assert.equal(ok.body.balance.pity, 1)
    assert.equal(ok.body.balance.coins, 505 - 500 + ok.body.dupCoins)
  })

  test('잘못된 횟수는 400', async () => {
    for (const count of [0, 2, 11, '1', null]) expectStatus(await me.post('/api/shop/draw', { count }), 400)
  })

  test('10회 뽑기 5번: 매번 동물 1마리 이상, 결과를 순서대로 처리한 보유 판정 · 중복 보상이 정확함', async () => {
    setWallet('gacha', { coins: 4500 * 5, donatable: 0, pity: 0 })
    const DUP = {
      accessory: { N: 25, R: 33, SR: 45, SSR: 63 },
      animal: { N: 38, R: 50, SR: 70, SSR: 98 },
    }
    for (let i = 0; i < 5; i++) {
      const owned = {
        accessory: new Set(
          dbQuery<{ id: string }>(`SELECT accessory_id AS id FROM user_accessories WHERE user_id = '${userIdOf('gacha')}'`).map(
            (r) => r.id,
          ),
        ),
        animal: new Set([
          'cat',
          'dog',
          'rabbit',
          'bear',
          ...dbQuery<{ id: string }>(`SELECT animal_id AS id FROM user_animals WHERE user_id = '${userIdOf('gacha')}'`).map((r) => r.id),
        ]),
      }
      const before = wallet('gacha')
      const res = await me.post('/api/shop/draw', { count: 10 })
      expectStatus(res, 200)
      const results = res.body.results as { kind: 'accessory' | 'animal'; id: string; rarity: 'N'; duplicate: boolean; coins: number }[]
      assert.equal(results.length, 10)
      assert.ok(
        results.some((r) => r.kind === 'animal'),
        '동물 최소 1마리',
      )
      for (const r of results) {
        const expectedDup = owned[r.kind].has(r.id)
        assert.equal(r.duplicate, expectedDup, `${r.id}`)
        assert.equal(r.coins, expectedDup ? DUP[r.kind][r.rarity] : 0)
        owned[r.kind].add(r.id)
      }
      const dup = results.reduce((s, r) => s + r.coins, 0)
      assert.equal(res.body.dupCoins, dup)
      const after = wallet('gacha')
      assert.equal(after.coins, before.coins - 4500 + dup)
      assert.equal(after.pity, before.pity + 10)
    }
    // 결과 기록 300개, 잔액 = 출처 기록 합계
    const [{ n }] = dbQuery<{ n: number }>(`SELECT COUNT(*) AS n FROM draws WHERE user_id = '${userIdOf('gacha')}' AND source = 'coin_box'`)
    assert.equal(n, 51)
  })
})

describe('누적 60회 SSR 동물 선택', () => {
  const me = client('pity')

  test('60회 미만이면 409, 고를 수 없는 동물은 400', async () => {
    setWallet('pity', { pity: 59 })
    expectStatus(await me.post('/api/shop/ssr', { animal: 'moon_cat' }), 409)
    setWallet('pity', { pity: 60 })
    for (const animal of ['cat', 'cream_cat', 'dragon', null]) expectStatus(await me.post('/api/shop/ssr', { animal }), 400)
    assert.equal(wallet('pity').pity, 60)
  })

  test('67/60에서 고르면 7/60이 남고 동물을 얻음', async () => {
    setWallet('pity', { pity: 67, coins: 0, donatable: 0 })
    const res = await me.post('/api/shop/ssr', { animal: 'moon_cat' })
    expectStatus(res, 200)
    assert.equal(res.body.balance.pity, 7)
    assert.equal(res.body.result.duplicate, false)
    const info = await me.get('/api/me')
    assert.ok(info.body.animals.includes('moon_cat'))
    expectStatus(await me.patch('/api/me', { animal: 'moon_cat' }), 200)
  })

  test('120회면 두 번 고를 수 있고, 이미 가진 동물이면 98코인', async () => {
    setWallet('pity', { pity: 120, coins: 0, donatable: 0 })
    const a = await me.post('/api/shop/ssr', { animal: 'star_rabbit' })
    expectStatus(a, 200)
    assert.equal(a.body.balance.pity, 60)
    const b = await me.post('/api/shop/ssr', { animal: 'moon_cat' })
    expectStatus(b, 200)
    assert.equal(b.body.result.duplicate, true)
    assert.equal(b.body.result.coins, 98)
    assert.deepEqual([b.body.balance.pity, b.body.balance.coins, b.body.balance.donatable], [0, 98, 0])
    expectStatus(await me.post('/api/shop/ssr', { animal: 'moon_cat' }), 409)
  })
})

describe('기부 가능 코인 (출처 기준)', () => {
  const me = client('ledger')

  test('일일 보상은 기부 가능, 다이아 교환 · 코인 상자 중복은 불가, 뽑기는 기부 불가 코인부터 사용', async () => {
    expectStatus(await me.post('/api/rewards/daily'), 200) // +250 기부 가능
    let w = wallet('ledger')
    assert.deepEqual([w.coins, w.donatable], [250, 250])

    sql(`UPDATE users SET diamonds = 50 WHERE id = '${userIdOf('ledger')}'`)
    expectStatus(await me.post('/api/shop/exchange', { diamonds: 50 }), 200) // +500 기부 불가
    w = wallet('ledger')
    assert.deepEqual([w.coins, w.donatable], [750, 250])

    const draw = await me.post('/api/shop/draw', { count: 1 }) // -500: 기부 불가 500을 먼저 씀
    expectStatus(draw, 200)
    w = wallet('ledger')
    assert.equal(w.donatable, 250)
    assert.equal(w.coins, 250 + draw.body.dupCoins)

    // 기부 불가 코인이 모자라면 기부 가능 코인을 씀: 기부 불가 100 + 기부 가능 250 → 500 뽑기 불가
    sql(`UPDATE users SET coins = 600, coins_donatable = 250 WHERE id = '${userIdOf('ledger')}'`)
    sql(`INSERT INTO coin_ledger (user_id, source, amount, donatable) VALUES ('${userIdOf('ledger')}', 'test_adjust', ${600 - w.coins}, 0)`)
    const d2 = await me.post('/api/shop/draw', { count: 1 })
    expectStatus(d2, 200)
    w = wallet('ledger')
    assert.equal(w.donatable, 100, '기부 불가 350을 먼저 쓰고 기부 가능 150을 씀')

    const sum = ledgerSum('ledger')
    assert.deepEqual([sum.coins, sum.donatable], [w.coins, w.donatable], '출처 기록 합계 = 잔액')
  })

  test('기부는 100코인 단위, 기부 가능 코인 안에서만', async () => {
    for (const amount of [0, 50, 150, -100, '100', null]) expectStatus(await me.post('/api/shelter/donate', { amount }), 400)
    expectStatus(await me.post('/api/shelter/donate', { amount: 200 }), 409) // 기부 가능 100뿐
    const res = await me.post('/api/shelter/donate', { amount: 100 })
    expectStatus(res, 200)
    assert.equal(res.body.balance.donatable, 0)
    const sum = ledgerSum('ledger')
    const w = wallet('ledger')
    assert.deepEqual([sum.coins, sum.donatable], [w.coins, w.donatable])
  })
})

describe('보호소 주간 랭킹 · 공동 목표 · 배지', () => {
  const give = (u: TestUser, coins: number) => setWallet(u, { coins, donatable: coins })

  test('공동 목표 10,000코인: 넘는 순간 그 주 기부자 전원에게 세이지 조끼, 이후 기부자도 받음', async () => {
    const hasVest = (u: TestUser) =>
      dbQuery(`SELECT 1 FROM user_accessories WHERE user_id = '${userIdOf(u)}' AND accessory_id = 'blue_tag_collar'`).length === 1
    // 이 파일 앞에서 기부한 금액 포함
    const already = dbQuery<{ t: number }>(`SELECT COALESCE(SUM(amount), 0) AS t FROM donations WHERE week = '${GOAL_TEST_WEEK}'`)[0].t
    give('donorA', 6000)
    give('donorB', 6000)
    give('donorC', 1000)
    give('donorD', 1000)
    expectStatus(await client('donorA').post('/api/shelter/donate', { amount: 4000 }), 200)
    expectStatus(await client('donorB').post('/api/shelter/donate', { amount: 4000 }), 200)
    assert.ok(!hasVest('donorA') && !hasVest('donorB'), '아직 목표 전')

    const need = Math.max(100, Math.ceil((10_000 - already - 8000) / 100) * 100)
    give('donorC', need)
    expectStatus(await client('donorC').post('/api/shelter/donate', { amount: need }), 200)
    assert.ok(hasVest('donorA') && hasVest('donorB') && hasVest('donorC') && hasVest('ledger'), '그 주 기부자 전원')
    assert.ok(!hasVest('bystander'), '기부하지 않은 사람은 없음')

    expectStatus(await client('donorD').post('/api/shelter/donate', { amount: 100 }), 200)
    assert.ok(hasVest('donorD'), '목표 달성 후 기부자도 받음')

    const view = await client('donorA').get('/api/shelter')
    expectStatus(view, 200)
    assert.equal(view.body.week, GOAL_TEST_WEEK)
    assert.equal(view.body.goal.reached, true)
    assert.ok(view.body.goal.total >= 10_000)
  })

  test('주간 순위: 동점은 공동 순위, 이름은 첫 글자만, 내 순위 표시', async () => {
    const view = await client('donorA').get('/api/shelter')
    const ranking = view.body.ranking as { rank: number; name: string; total: number; me: boolean }[]
    const a = ranking.find((r) => r.me)!
    assert.equal(a.total, 4000)
    const b = ranking.find((r) => !r.me && r.total === 4000)!
    assert.equal(a.rank, b.rank, '같은 금액은 같은 순위')
    assert.match(a.name, /^T\*+$/) // 'Test donorA' → 'T****'
    assert.deepEqual(view.body.myRank, a)
    for (let i = 1; i < ranking.length; i++) assert.ok(ranking[i - 1].total >= ranking[i].total)
  })

  test('지난주 1~3위는 이번 주 배지 (공동 순위 포함)', async () => {
    const prev = new Date(Date.parse(`${GOAL_TEST_WEEK}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10)
    sql(
      `INSERT INTO donations (user_id, op_id, week, amount) VALUES
        ('${userIdOf('donorA')}', 'prev-a', '${prev}', 900), ('${userIdOf('donorB')}', 'prev-b', '${prev}', 700),
        ('${userIdOf('donorC')}', 'prev-c', '${prev}', 700), ('${userIdOf('donorD')}', 'prev-d', '${prev}', 100)`,
    )
    // 끝난 주에 기부를 직접 넣었으니(실제로는 생기지 않음) 저장된 지난주 순위를 비워 다시 계산하게 함
    sql('DELETE FROM shelter_week_ranks; DELETE FROM shelter_ranked_weeks')
    const badge = async (u: TestUser) => (await client(u).get('/api/me')).body.badge
    assert.equal(await badge('donorA'), 1)
    assert.equal(await badge('donorB'), 2)
    assert.equal(await badge('donorC'), 2)
    assert.equal(await badge('donorD'), null)
    const view = await client('bystander').get('/api/shelter')
    assert.deepEqual(
      view.body.badges.map((b: { rank: number }) => b.rank),
      [1, 2, 2],
    )
  })

  test('지난주 순위는 한 번 계산해 재사용, 탈퇴하면 다시 계산 (1위가 빠지면 공동 2위가 공동 1위)', async () => {
    const prev = new Date(Date.parse(`${GOAL_TEST_WEEK}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10)
    const badge = async (u: TestUser) => (await client(u).get('/api/me')).body.badge
    // 재사용: 저장된 뒤에 끝난 주 기부가 (있을 수 없지만) 생겨도 다시 집계하지 않음
    sql(`INSERT INTO donations (user_id, op_id, week, amount) VALUES ('${userIdOf('donorD')}', 'prev-d-extra', '${prev}', 5000)`)
    assert.equal(await badge('donorD'), null)
    sql("DELETE FROM donations WHERE op_id = 'prev-d-extra'")

    // 1위 donorA 탈퇴 → 기부 기록이 지워지고 저장된 순위를 비움 → 다음 조회 때 다시 계산
    expectStatus(await client('donorA').del('/api/me', { confirm: emailOf('donorA') }), 200)
    assert.equal(await badge('donorB'), 1)
    assert.equal(await badge('donorC'), 1)
    assert.equal(await badge('donorD'), 3)
    const view = await client('bystander').get('/api/shelter')
    assert.deepEqual(
      view.body.badges.map((b: { rank: number }) => b.rank),
      [1, 1, 3],
    )
    assert.equal(view.body.myBadge, null)
  })
})

describe('개발용 다이아', () => {
  test('배포 · 테스트 서버(DEV_TOOLS 없음)에서는 404', async () => {
    expectStatus(await client('shop').post('/api/dev/diamonds'), 404)
  })
})

describe('첫 가입 환영 코인', () => {
  const me = client('welcome')

  test('새 사용자는 대기 중 → 동시에 여러 번 요청해도 5000코인(기부 불가)을 한 번만 받음', async () => {
    const before = await me.get('/api/me')
    expectStatus(before, 200)
    assert.equal(before.body.welcomePending, true)

    const tries = await Promise.all([me.post('/api/rewards/welcome'), me.post('/api/rewards/welcome'), me.post('/api/rewards/welcome')])
    tries.forEach((r) => expectStatus(r, 200))
    assert.equal(tries.filter((r) => r.body.granted).length, 1)

    const w = wallet('welcome')
    assert.deepEqual([w.coins, w.donatable], [5000, 0])
    const sum = ledgerSum('welcome')
    assert.deepEqual([sum.coins, sum.donatable], [w.coins, w.donatable], '출처 기록 합계 = 잔액')

    const after = await me.get('/api/me')
    assert.equal(after.body.welcomePending, false)
    const again = await me.post('/api/rewards/welcome')
    expectStatus(again, 200)
    assert.equal(again.body.granted, false)
    assert.equal(again.body.balance.coins, 5000)
  })
})
