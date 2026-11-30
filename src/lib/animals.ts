import type { Rarity } from './api'

/**
 * 동물 목록 (화면용) — 서버 목록은 functions/_lib/animals.ts (단위 테스트가 두 목록이 같은지 확인)
 * starter(고양이 · 강아지 · 토끼 · 곰)는 기본 제공, 나머지(여우 · 햄스터 · 펭귄 포함)는 코인 뽑기 · SSR 선택으로 얻음
 * 그림: public/animals/<id>.webp (npm run images:webp) — 원본(1254×1254)을 동물 · 액세서리 모두 같은 영역으로 잘라 208×256으로 줄인 것
 *   (같은 영역이라 액세서리 그림을 그대로 겹치면 착용 위치가 맞음). w = 그 너비
 */
export interface Animal {
  id: string
  name: string
  rarity: Rarity
  w: number
  /** 처음부터 가진 동물 */
  starter?: boolean
  /** ⚠️ 임시 그림(기본 동물 색만 바꾼 것) — 실제 그림이 오면 같은 id 파일을 덮어쓰고 이 표시만 지우면 됨 (보유 기록은 id 기준이라 그대로) */
  placeholder?: boolean
}

export const ANIMALS: Animal[] = [
  { id: 'cat', name: '고양이', rarity: 'N', w: 208, starter: true },
  { id: 'dog', name: '강아지', rarity: 'N', w: 208, starter: true },
  { id: 'rabbit', name: '토끼', rarity: 'N', w: 208, starter: true },
  { id: 'bear', name: '곰', rarity: 'N', w: 208, starter: true },
  { id: 'fox', name: '여우', rarity: 'N', w: 208 },
  { id: 'hamster', name: '햄스터', rarity: 'N', w: 208 },
  { id: 'penguin', name: '펭귄', rarity: 'N', w: 208 },
  { id: 'cream_cat', name: '고등어 고양이', rarity: 'R', w: 208 },
  { id: 'caramel_dog', name: '캐러멜 강아지', rarity: 'R', w: 208, placeholder: true },
  { id: 'calico_cat', name: '삼색 고양이', rarity: 'SR', w: 208 },
  { id: 'silver_rabbit', name: '은빛 토끼', rarity: 'SR', w: 208, placeholder: true },
  { id: 'honey_bear', name: '꿀빛 곰', rarity: 'SR', w: 208, placeholder: true },
  { id: 'moon_cat', name: '달빛 고양이', rarity: 'SSR', w: 208 },
  { id: 'star_rabbit', name: '별빛 토끼', rarity: 'SSR', w: 208, placeholder: true },
]

export const ANIMAL_IMAGE_HEIGHT = 256
export const DEFAULT_ANIMAL = 'cat'

/** 모르는 id(목록에서 빠진 동물 등)는 기본 동물로 */
export const findAnimal = (id: string | undefined): Animal =>
  ANIMALS.find((a) => a.id === id) ?? ANIMALS.find((a) => a.id === DEFAULT_ANIMAL)!
