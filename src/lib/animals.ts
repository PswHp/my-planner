import type { Rarity } from './api'

/**
 * 동물 목록 (화면용) — 서버 목록은 functions/_lib/animals.ts (단위 테스트가 두 목록이 같은지 확인)
 * 그림: public/animals/<id>.png — 원본(1254×1254)의 투명 여백을 잘라 높이 256px로 줄인 것. w = 그 너비
 */
export interface Animal {
  id: string
  name: string
  rarity: Rarity
  w: number
}

export const ANIMALS: Animal[] = [
  { id: 'cat', name: '고양이', rarity: 'N', w: 190 },
  { id: 'dog', name: '강아지', rarity: 'N', w: 230 },
  { id: 'rabbit', name: '토끼', rarity: 'N', w: 175 },
  { id: 'bear', name: '곰', rarity: 'N', w: 212 },
  { id: 'fox', name: '여우', rarity: 'N', w: 199 },
  { id: 'hamster', name: '햄스터', rarity: 'N', w: 208 },
  { id: 'penguin', name: '펭귄', rarity: 'N', w: 190 },
]

export const ANIMAL_IMAGE_HEIGHT = 256
export const DEFAULT_ANIMAL = 'cat'

/** 모르는 id(목록에서 빠진 동물 등)는 기본 동물로 */
export const findAnimal = (id: string | undefined): Animal =>
  ANIMALS.find((a) => a.id === id) ?? ANIMALS.find((a) => a.id === DEFAULT_ANIMAL)!
