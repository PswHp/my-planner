import type { Rarity } from './rewards.ts'

/**
 * 동물 목록 — 화면용 이름 · 그림은 src/lib/animals.ts (단위 테스트가 두 목록이 같은지 확인)
 * id는 그림 파일(public/animals/<id>.webp)과 사용자 보유 기록(user_animals)에 연결되므로 바꾸지 마세요.
 * starter: 모든 사용자가 처음부터 가진 동물 (N등급 중 고양이 · 강아지 · 토끼 · 곰). 나머지는 뽑기 · SSR 선택으로 얻습니다.
 * 뽑기에서는 같은 등급이면 starter 여부와 관계없이 같은 확률로 나옵니다 (가진 동물이 나오면 중복 보상).
 */
export const ANIMALS: { id: string; rarity: Rarity; starter?: boolean }[] = [
  { id: 'cat', rarity: 'N', starter: true },
  { id: 'dog', rarity: 'N', starter: true },
  { id: 'rabbit', rarity: 'N', starter: true },
  { id: 'bear', rarity: 'N', starter: true },
  { id: 'fox', rarity: 'N' },
  { id: 'hamster', rarity: 'N' },
  { id: 'penguin', rarity: 'N' },
  { id: 'cream_cat', rarity: 'R' },
  { id: 'caramel_dog', rarity: 'R' },
  { id: 'calico_cat', rarity: 'SR' },
  { id: 'silver_rabbit', rarity: 'SR' },
  { id: 'honey_bear', rarity: 'SR' },
  { id: 'moon_cat', rarity: 'SSR' },
  { id: 'star_rabbit', rarity: 'SSR' },
]

export const DEFAULT_ANIMAL = 'cat'

export const findAnimal = (id: unknown) => (typeof id === 'string' ? ANIMALS.find((a) => a.id === id) : undefined)

/** 처음부터 가지고 있는 동물 */
export const isStarter = (id: string) => !!findAnimal(id)?.starter

/** 사용자가 가진 동물 id 목록 — 기본 동물(starter) + user_animals 기록 (목록에서 빠진 동물은 제외) */
export function ownedAnimalIds(rows: { animal_id: string }[]): string[] {
  const owned = new Set(rows.map((r) => r.animal_id))
  return ANIMALS.filter((a) => a.starter || owned.has(a.id)).map((a) => a.id)
}

export const animalsQuery = (db: D1Database, uid: string) => db.prepare('SELECT animal_id FROM user_animals WHERE user_id = ?').bind(uid)
