import { ANIMALS } from './animals.ts'
import { ACCESSORIES, type Rarity } from './rewards.ts'

/* ==========================================================================
   상자 · 뽑기 — 확률, 중복 보상, 결과 정하기 (순수 함수, 난수는 바꿔 넣을 수 있음)
   같은 유형 · 등급 칸의 아이템은 그 칸의 확률을 똑같이 나눠 가집니다.
========================================================================== */
export type Kind = 'accessory' | 'animal'
export type Random = () => number

export interface Pick {
  kind: Kind
  id: string
  rarity: Rarity
}
export interface Resolved extends Pick {
  /** 이미 가지고 있어서 코인으로 바뀌었는지 */
  duplicate: boolean
  /** 중복 보상 코인 (새로 얻었으면 0) */
  coins: number
}

/** 일일 접속 상자 — 액세서리만, 등급 확률(%) */
export const DAILY_BOX: [Rarity, number][] = [
  ['N', 78],
  ['R', 18],
  ['SR', 3.6],
  ['SSR', 0.4],
]

/** 코인 상자 1회 — [유형, 등급, 확률(%)] (합계 100) */
export const COIN_BOX: [Kind, Rarity, number][] = [
  ['accessory', 'N', 44],
  ['animal', 'N', 21],
  ['accessory', 'R', 19],
  ['animal', 'R', 6],
  ['accessory', 'SR', 6],
  ['animal', 'SR', 2],
  ['accessory', 'SSR', 1],
  ['animal', 'SSR', 1],
]

/** 10회 뽑기가 전부 액세서리일 때 마지막을 바꿀 동물의 등급 비율 */
export const GUARANTEE_ANIMAL: [Rarity, number][] = [
  ['N', 21],
  ['R', 6],
  ['SR', 2],
  ['SSR', 1],
]

export const COIN_BOX_PRICE = { 1: 500, 10: 4500 } as const
export type DrawCount = keyof typeof COIN_BOX_PRICE

/** 누적 이만큼 뽑으면 SSR 동물을 하나 골라 받음 (초과분은 이월) */
export const PITY_TARGET = 60
export const PITY_CHOICES = ['moon_cat', 'star_rabbit']

/** 이미 가진 아이템이 나왔을 때 주는 코인 */
export const DUP_COINS = {
  daily: { N: 50, R: 65, SR: 90, SSR: 125 },
  coinAccessory: { N: 25, R: 33, SR: 45, SSR: 63 },
  coinAnimal: { N: 38, R: 50, SR: 70, SSR: 98 },
} satisfies Record<string, Record<Rarity, number>>

export const dupCoins = (source: 'daily' | 'coin', kind: Kind, rarity: Rarity) =>
  source === 'daily' ? DUP_COINS.daily[rarity] : kind === 'animal' ? DUP_COINS.coinAnimal[rarity] : DUP_COINS.coinAccessory[rarity]

/** 매일 첫 접속 보상 */
export const DAILY_LOGIN_COINS = 250
/** 첫 가입 환영 코인 (계정당 1회, 기부 불가) */
export const WELCOME_COINS = 5000
/** 다이아 1개 = 코인 10개 */
export const COINS_PER_DIAMOND = 10

/** 암호학적 난수 0 이상 1 미만 */
export const secureRandom: Random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32

/** 가중치 목록에서 하나 고르기 */
export function weighted<T>(items: [T, number][], rnd: Random): T {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let roll = rnd() * total
  for (const [item, w] of items) {
    if (roll < w) return item
    roll -= w
  }
  return items[items.length - 1][0]
}

/** 뽑기에 나오는 아이템 (같은 유형 · 등급) */
export function poolOf(kind: Kind, rarity: Rarity): string[] {
  return kind === 'animal'
    ? ANIMALS.filter((a) => a.rarity === rarity).map((a) => a.id)
    : ACCESSORIES.filter((a) => a.pool && a.rarity === rarity).map((a) => a.id)
}

const pickFrom = (kind: Kind, rarity: Rarity, rnd: Random): Pick => {
  const pool = poolOf(kind, rarity)
  return { kind, rarity, id: pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))] }
}

/** 일일 접속 상자 1개 */
export const drawDailyBox = (rnd: Random = secureRandom): Pick => pickFrom('accessory', weighted(DAILY_BOX, rnd), rnd)

/** 코인 상자 1회 */
export function drawCoinBox(rnd: Random = secureRandom): Pick {
  const [kind, rarity] = weighted(
    COIN_BOX.map(([k, r, w]) => [[k, r] as const, w]),
    rnd,
  )
  return pickFrom(kind, rarity, rnd)
}

/** 코인 상자 n회 — 10회가 전부 액세서리면 마지막을 동물로 바꿈 */
export function drawCoinBoxes(count: DrawCount, rnd: Random = secureRandom): Pick[] {
  const picks = Array.from({ length: count }, () => drawCoinBox(rnd))
  if (count === 10 && picks.every((p) => p.kind === 'accessory')) {
    picks[picks.length - 1] = pickFrom('animal', weighted(GUARANTEE_ANIMAL, rnd), rnd)
  }
  return picks
}

/**
 * 보유 판정 · 중복 보상 — 결과를 순서대로 처리 (한 묶음에서 새 아이템이 두 번 나오면 첫 번째만 획득)
 * owned는 바꾸지 않음
 */
export function resolvePicks(
  picks: Pick[],
  owned: { accessories: Iterable<string>; animals: Iterable<string> },
  source: 'daily' | 'coin',
): Resolved[] {
  const have = { accessory: new Set(owned.accessories), animal: new Set(owned.animals) }
  return picks.map((p) => {
    const duplicate = have[p.kind].has(p.id)
    have[p.kind].add(p.id)
    return { ...p, duplicate, coins: duplicate ? dupCoins(source, p.kind, p.rarity) : 0 }
  })
}

/** 부족한 코인을 채우는 최소 다이아 */
export const diamondsFor = (coins: number) => Math.ceil(Math.max(0, coins) / COINS_PER_DIAMOND)
