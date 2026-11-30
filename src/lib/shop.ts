import type { Rarity } from './api'

/**
 * 상점 화면에 보여주는 값 — 실제 계산은 서버(functions/_lib/gacha.ts)가 하고, 단위 테스트가 두 쪽 값이 같은지 확인합니다.
 * 확률은 화면의 '확률 보기'에 그대로 공개합니다.
 */
export const DRAW_PRICE = { 1: 500, 10: 4500 } as const
export const COINS_PER_DIAMOND = 10
export const PITY_TARGET = 60
export const PITY_CHOICES = ['moon_cat', 'star_rabbit']
export const DAILY_LOGIN_COINS = 250

/** 코인 상자 1회 [유형, 등급, 확률 %] */
export const COIN_BOX_ODDS: ['accessory' | 'animal', Rarity, number][] = [
  ['accessory', 'N', 44],
  ['animal', 'N', 21],
  ['accessory', 'R', 19],
  ['animal', 'R', 6],
  ['accessory', 'SR', 6],
  ['animal', 'SR', 2],
  ['accessory', 'SSR', 1],
  ['animal', 'SSR', 1],
]

/** 일일 접속 상자 (액세서리만) [등급, 확률 %] */
export const DAILY_BOX_ODDS: [Rarity, number][] = [
  ['N', 78],
  ['R', 18],
  ['SR', 3.6],
  ['SSR', 0.4],
]

/** 중복 보상 코인 */
export const DUP_COINS = {
  daily: { N: 50, R: 65, SR: 90, SSR: 125 },
  coinAccessory: { N: 25, R: 33, SR: 45, SSR: 63 },
  coinAnimal: { N: 38, R: 50, SR: 70, SSR: 98 },
} satisfies Record<string, Record<Rarity, number>>

/** 다이아 충전 상품 (결제 연동 전 — 화면에만 표시) */
export const DIAMOND_PRODUCTS = [
  { diamonds: 100, price: 1100 },
  { diamonds: 500, price: 5500 },
  { diamonds: 900, price: 9900 },
]

/** 부족한 코인을 채우는 최소 다이아 */
export const diamondsFor = (coins: number) => Math.ceil(Math.max(0, coins) / COINS_PER_DIAMOND)
