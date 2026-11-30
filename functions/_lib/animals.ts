import type { Rarity } from './rewards'

/**
 * 동물 목록 — 화면용 이름 · 그림은 src/lib/animals.ts (단위 테스트가 두 목록이 같은지 확인)
 * N등급은 모든 사용자에게 기본 제공. 더 높은 등급은 나중에 획득 기능과 함께 user_animals 같은 표로 관리.
 */
export const ANIMALS: { id: string; rarity: Rarity }[] = [
  { id: 'cat', rarity: 'N' },
  { id: 'dog', rarity: 'N' },
  { id: 'rabbit', rarity: 'N' },
  { id: 'bear', rarity: 'N' },
  { id: 'fox', rarity: 'N' },
  { id: 'hamster', rarity: 'N' },
  { id: 'penguin', rarity: 'N' },
]

export const DEFAULT_ANIMAL = 'cat'

/** 지금 고를 수 있는 동물인지 (현재는 기본 제공 N등급만) */
export const canSelectAnimal = (id: unknown): id is string => typeof id === 'string' && ANIMALS.some((a) => a.id === id && a.rarity === 'N')
