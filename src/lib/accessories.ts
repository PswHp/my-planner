import type { Rarity } from './api'

/**
 * 액세서리 목록 (화면용) — 서버 목록은 functions/_lib/rewards.ts (단위 테스트가 두 목록이 같은지 확인)
 * 그림:
 *  - public/accessories/<id>.png       동물 그림과 같은 영역 · 크기(208×256)의 투명 캔버스에 착용 위치대로 그린 것 → 동물 위에 그대로 겹침
 *  - public/accessories/icons/<id>.png 아이템만 잘라 96×96 정사각에 맞춘 것 (목록 · 보상 화면용)
 */
export type Slot = 'neck' | 'chest' | 'face' | 'head'

/** 착용 부위 — 이 순서대로 겹쳐 그림 (뒤에 있을수록 위) */
export const SLOTS: Slot[] = ['neck', 'chest', 'face', 'head']
export const SLOT_LABEL: Record<Slot, string> = { head: '머리', face: '얼굴', neck: '목', chest: '가슴' }

/** 화면에 보여주는 부위 순서 (위에서 아래로) */
export const SLOT_DISPLAY: Slot[] = ['head', 'face', 'neck', 'chest']

export interface AccessoryInfo {
  id: string
  name: string
  rarity: Rarity
  slot: Slot
  /** 특정 동물 전용이면 동물 id 목록, 범용이면 null */
  species: string[] | null
}

export const ACCESSORIES: AccessoryInfo[] = [
  { id: 'flower_clip', name: '꽃 핀', rarity: 'N', slot: 'head', species: null },
  { id: 'round_glasses', name: '동그란 안경', rarity: 'N', slot: 'face', species: null },
  { id: 'square_glasses', name: '네모 안경', rarity: 'N', slot: 'face', species: null },
  { id: 'sunglasses', name: '선글라스', rarity: 'N', slot: 'face', species: null },
  { id: 'bandana', name: '반다나', rarity: 'N', slot: 'neck', species: null },
  { id: 'bow_tie', name: '나비넥타이', rarity: 'N', slot: 'neck', species: null },
  { id: 'scarf', name: '목도리', rarity: 'N', slot: 'neck', species: null },
  { id: 'heart_pin', name: '하트 핀', rarity: 'N', slot: 'chest', species: null },
  { id: 'leaf_pin', name: '나뭇잎 핀', rarity: 'N', slot: 'chest', species: null },
  { id: 'star_pin', name: '별 핀', rarity: 'N', slot: 'chest', species: null },
]

export const findAccessoryInfo = (id: string) => ACCESSORIES.find((a) => a.id === id)

/** 착용 목록을 그리는 순서(부위 순)로 정렬 — 목록에 없는 id는 뺌 */
export function sortOutfit(ids: string[] | undefined): AccessoryInfo[] {
  const list = (ids ?? []).flatMap((id) => findAccessoryInfo(id) ?? [])
  return list.sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot))
}

export const canWear = (a: AccessoryInfo, animal: string) => a.species === null || a.species.includes(animal)
