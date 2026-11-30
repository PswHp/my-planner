/** 상자 · 뽑기 규칙 (functions/_lib/gacha.ts) · 주간 집계 (week.ts) · 보호소 이름 가리기 (shelter.ts) */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { ANIMALS } from '../../functions/_lib/animals.ts'
import {
  COIN_BOX,
  DAILY_BOX,
  diamondsFor,
  drawCoinBox,
  drawCoinBoxes,
  drawDailyBox,
  DUP_COINS,
  GUARANTEE_ANIMAL,
  poolOf,
  resolvePicks,
  weighted,
  type Pick,
} from '../../functions/_lib/gacha.ts'
import { ACCESSORIES } from '../../functions/_lib/rewards.ts'
import { badgeFrom, maskName } from '../../functions/_lib/shelter.ts'
import { nextResetAt, previousWeek, rankTotals, weekOf } from '../../functions/_lib/week.ts'

/** 정해진 값을 차례로 돌려주는 난수 */
const seq = (...values: number[]) => {
  let i = 0
  return () => values[i++ % values.length]
}

describe('출시 목록 · 확률표', () => {
  test('뽑기 액세서리 43종(N 15 · R 9 · SR 14 · SSR 5) + 이벤트 이름표 목걸이, 데일루미 14종 (N 7 · R 2 · SR 3 · SSR 2)', () => {
    const byRarity = (list: { rarity: string; pool?: boolean }[], r: string) =>
      list.filter((x) => x.rarity === r && x.pool !== false).length
    assert.deepEqual(
      ['N', 'R', 'SR', 'SSR'].map((r) => byRarity(ACCESSORIES, r)),
      [15, 9, 14, 5],
    )
    assert.deepEqual(
      ['N', 'R', 'SR', 'SSR'].map((r) => byRarity(ANIMALS, r)),
      [7, 2, 3, 2],
    )
    assert.deepEqual(
      poolOf('animal', 'N'),
      ['cat', 'dog', 'rabbit', 'bear', 'fox', 'hamster', 'penguin'],
      '뽑기에는 기본 동물도 같은 확률로 포함',
    )
    assert.deepEqual(
      ACCESSORIES.filter((a) => !a.pool).map((a) => [a.id, a.slot]),
      [['blue_tag_collar', 'neck']],
    )
  })

  test('확률 합계: 일일 상자 100%, 코인 상자 100% (액세서리 70 · 동물 30)', () => {
    const sum = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) * 10) / 10
    assert.equal(sum(DAILY_BOX.map(([, w]) => w)), 100)
    assert.equal(sum(COIN_BOX.map(([, , w]) => w)), 100)
    assert.equal(sum(COIN_BOX.filter(([k]) => k === 'accessory').map(([, , w]) => w)), 70)
    assert.equal(sum(COIN_BOX.filter(([k]) => k === 'animal').map(([, , w]) => w)), 30)
    assert.deepEqual(GUARANTEE_ANIMAL, [
      ['N', 21],
      ['R', 6],
      ['SR', 2],
      ['SSR', 1],
    ])
  })

  test('가중치 고르기: 경계값', () => {
    const items: [string, number][] = [
      ['a', 44],
      ['b', 21],
      ['c', 35],
    ]
    assert.equal(
      weighted(items, () => 0),
      'a',
    )
    assert.equal(
      weighted(items, () => 0.4399),
      'a',
    )
    assert.equal(
      weighted(items, () => 0.44),
      'b',
    )
    assert.equal(
      weighted(items, () => 0.6499),
      'b',
    )
    assert.equal(
      weighted(items, () => 0.65),
      'c',
    )
    assert.equal(
      weighted(items, () => 0.9999),
      'c',
    )
  })

  test('같은 유형 · 등급 안에서는 균등하게 (일일 상자 N 15종)', () => {
    // 첫 난수: 등급(0 → N), 두 번째: 그 등급 안의 아이템
    const n = poolOf('accessory', 'N')
    assert.equal(n.length, 15)
    assert.deepEqual(
      n.map((_, i) => drawDailyBox(seq(0, (i + 0.5) / n.length)).id),
      n,
    )
    // 0.999 → SSR (78 + 18 + 3.6 = 99.6% 이후)
    assert.equal(drawDailyBox(seq(0.997, 0)).rarity, 'SSR')
    assert.equal(drawDailyBox(seq(0.995, 0)).rarity, 'SR')
  })

  test('일일 상자에는 이벤트 액세서리(이름표 목걸이)와 동물이 나오지 않음', () => {
    for (let i = 0; i < 2000; i++) {
      const p = drawDailyBox()
      assert.equal(p.kind, 'accessory')
      assert.notEqual(p.id, 'blue_tag_collar')
    }
  })

  test('코인 상자 칸 경계: 액세서리 N 44% → 동물 N 21% → …', () => {
    assert.deepEqual(pickKind(0), ['accessory', 'N'])
    assert.deepEqual(pickKind(0.4399), ['accessory', 'N'])
    assert.deepEqual(pickKind(0.44), ['animal', 'N'])
    assert.deepEqual(pickKind(0.65), ['accessory', 'R'])
    assert.deepEqual(pickKind(0.84), ['animal', 'R'])
    assert.deepEqual(pickKind(0.9), ['accessory', 'SR'])
    assert.deepEqual(pickKind(0.96), ['animal', 'SR'])
    assert.deepEqual(pickKind(0.98), ['accessory', 'SSR'])
    assert.deepEqual(pickKind(0.99), ['animal', 'SSR'])
  })
})

function pickKind(r: number) {
  const p = drawCoinBox(seq(r, 0))
  return [p.kind, p.rarity]
}

describe('10회 뽑기 보장', () => {
  test('10개가 전부 액세서리면 마지막만 동물로 (등급 21:6:2:1)', () => {
    // 뽑기 10번 모두 0(액세서리 N) → 보장: 등급 난수 0.95 → SR 동물 (21+6=27, 29 → 0.9~0.966)
    const rnd = seq(...Array(20).fill(0), 0.95, 0)
    const picks = drawCoinBoxes(10, rnd)
    assert.equal(picks.length, 10)
    assert.ok(picks.slice(0, 9).every((p) => p.kind === 'accessory'))
    assert.deepEqual(picks[9], { kind: 'animal', rarity: 'SR', id: 'calico_cat' })
  })

  test('동물이 하나라도 있으면 바꾸지 않음', () => {
    // 첫 번째만 동물 N(0.5), 나머지 액세서리
    const rnd = seq(0.5, 0, ...Array(18).fill(0))
    const picks = drawCoinBoxes(10, rnd)
    assert.equal(picks.filter((p) => p.kind === 'animal').length, 1)
    assert.equal(picks[9].kind, 'accessory')
  })

  test('1회 뽑기는 보장 없음', () => {
    assert.equal(drawCoinBoxes(1, seq(0, 0))[0].kind, 'accessory')
  })

  test('무작위 10회 뽑기 1000번: 항상 동물 1마리 이상', () => {
    for (let i = 0; i < 1000; i++) assert.ok(drawCoinBoxes(10).some((p) => p.kind === 'animal'))
  })
})

describe('보유 판정 · 중복 보상', () => {
  const p = (kind: Pick['kind'], id: string, rarity: Pick['rarity']): Pick => ({ kind, id, rarity })

  test('묶음 안에서 처음 나온 새 아이템은 획득, 두 번째부터 중복 (순서대로)', () => {
    const picks = [
      p('accessory', 'star_pin', 'R'),
      p('animal', 'cream_cat', 'R'),
      p('accessory', 'star_pin', 'R'),
      p('animal', 'dog', 'N'), // 기본 제공 동물 → 중복
      p('animal', 'cream_cat', 'R'),
      p('accessory', 'bow_tie', 'N'), // 이미 가짐
    ]
    const out = resolvePicks(picks, { accessories: ['bow_tie'], animals: ['cat', 'dog', 'rabbit', 'bear'] }, 'coin')
    assert.deepEqual(
      out.map((r) => [r.id, r.duplicate, r.coins]),
      [
        ['star_pin', false, 0],
        ['cream_cat', false, 0],
        ['star_pin', true, 33],
        ['dog', true, 38],
        ['cream_cat', true, 50],
        ['bow_tie', true, 25],
      ],
    )
  })

  test('중복 보상표: 일일 상자 · 코인 상자 액세서리 · 코인 상자 동물', () => {
    assert.deepEqual(DUP_COINS.daily, { N: 50, R: 65, SR: 90, SSR: 125 })
    assert.deepEqual(DUP_COINS.coinAccessory, { N: 25, R: 33, SR: 45, SSR: 63 })
    assert.deepEqual(DUP_COINS.coinAnimal, { N: 38, R: 50, SR: 70, SSR: 98 })
    const [daily] = resolvePicks([p('accessory', 'aurora_crown', 'SSR')], { accessories: ['aurora_crown'], animals: [] }, 'daily')
    assert.equal(daily.coins, 125)
  })

  test('가진 목록은 바꾸지 않음', () => {
    const owned = { accessories: ['bow_tie'], animals: ['cat'] }
    resolvePicks([p('accessory', 'star_pin', 'R')], owned, 'coin')
    assert.deepEqual(owned, { accessories: ['bow_tie'], animals: ['cat'] })
  })

  test('부족한 코인을 채우는 최소 다이아 (1다이아 = 10코인)', () => {
    assert.equal(diamondsFor(255), 26)
    assert.equal(diamondsFor(250), 25)
    assert.equal(diamondsFor(1), 1)
    assert.equal(diamondsFor(0), 0)
  })
})

describe('주간 집계 (한국 시간 월요일 00:00)', () => {
  test('주의 시작 = 그 주 월요일', () => {
    assert.equal(weekOf('2026-11-30'), '2026-11-30') // 월
    assert.equal(weekOf('2026-12-06'), '2026-11-30') // 일
    assert.equal(weekOf('2026-12-07'), '2026-12-07') // 다음 월
    assert.equal(weekOf('2027-01-01'), '2026-12-28') // 해 넘김
    assert.equal(previousWeek('2026-11-30'), '2026-11-23')
  })

  test('다음 집계 시각 = 다음 주 월요일 00:00 KST = 일요일 15:00 UTC', () => {
    assert.equal(nextResetAt('2026-11-30'), '2026-12-06T15:00:00.000Z')
  })

  test('동점은 공동 순위 (1, 1, 3)', () => {
    const ranked = rankTotals([
      { user_id: 'c', total: 100 },
      { user_id: 'a', total: 300 },
      { user_id: 'b', total: 300 },
      { user_id: 'd', total: 50 },
    ])
    assert.deepEqual(
      ranked.map((r) => [r.user_id, r.rank]),
      [
        ['a', 1],
        ['b', 1],
        ['c', 3],
        ['d', 4],
      ],
    )
  })

  test('배지: 지난주 3위까지 (공동 순위 포함)', () => {
    const rows = [
      { user_id: 'a', name: null, email: 'a@x', total: 500 },
      { user_id: 'b', name: null, email: 'b@x', total: 300 },
      { user_id: 'c', name: null, email: 'c@x', total: 300 },
      { user_id: 'd', name: null, email: 'd@x', total: 100 },
    ]
    assert.equal(badgeFrom(rows, 'a'), 1)
    assert.equal(badgeFrom(rows, 'c'), 2)
    assert.equal(badgeFrom(rows, 'd'), null) // 4위
    assert.equal(badgeFrom(rows, 'zz'), null)
  })

  test('랭킹 이름은 첫 글자만', () => {
    assert.equal(maskName('김민수', 'x@y'), '김**')
    assert.equal(maskName('Al', 'x@y'), 'A*')
    assert.equal(maskName(null, 'helloworld@test'), 'h****')
    assert.equal(maskName('  ', 'z@test'), 'z*')
  })
})
