import type { Rarity } from './api'

/**
 * 액세서리 목록 (화면용) — 서버 목록은 functions/_lib/rewards.ts (단위 테스트가 두 목록이 같은지 확인)
 * 그림:
 *  - public/accessories/<id>.webp      동물 그림과 같은 영역 · 크기(208×256)의 투명 캔버스에 착용 위치대로 그린 것 → 동물 위에 그대로 겹침
 *  - public/accessories/icons/<id>.webp 아이템만 잘라 96×96 정사각에 맞춘 것 (목록 · 보상 화면용)
 */
export type Slot = 'body' | 'neck' | 'chest' | 'face' | 'head'

/** 착용 부위 — 이 순서대로 겹쳐 그림 (뒤에 있을수록 위) */
export const SLOTS: Slot[] = ['body', 'neck', 'chest', 'face', 'head']
export const SLOT_LABEL: Record<Slot, string> = { head: '머리', face: '얼굴', neck: '목', body: '몸', chest: '가슴' }

/** 화면에 보여주는 부위 순서 (위에서 아래로) */
export const SLOT_DISPLAY: Slot[] = ['head', 'face', 'neck', 'body', 'chest']

export interface AccessoryInfo {
  id: string
  name: string
  rarity: Rarity
  slot: Slot
  /** 특정 동물 전용이면 동물 id 목록, 범용이면 null */
  species: string[] | null
  /** ⚠️ 임시 그림 — 실제 그림이 오면 같은 id 파일을 덮어쓰고 이 표시만 지우면 됨 */
  placeholder?: boolean
}

export const ACCESSORIES: AccessoryInfo[] = [
  { id: 'round_glasses', name: '둥근 안경', rarity: 'N', slot: 'face', species: null },
  { id: 'square_glasses', name: '사각 안경', rarity: 'N', slot: 'face', species: null },
  { id: 'leaf_pin', name: '나뭇잎 핀', rarity: 'N', slot: 'chest', species: null },
  { id: 'bow_tie', name: '나비넥타이', rarity: 'N', slot: 'neck', species: null },
  { id: 'star_pin', name: '별 핀', rarity: 'R', slot: 'chest', species: null },
  { id: 'heart_pin', name: '하트 핀', rarity: 'R', slot: 'chest', species: null },
  { id: 'flower_clip', name: '꽃핀', rarity: 'R', slot: 'head', species: null },
  { id: 'bandana', name: '반다나', rarity: 'R', slot: 'neck', species: null },
  { id: 'sunglasses', name: '선글라스', rarity: 'SR', slot: 'face', species: null },
  { id: 'scarf', name: '스카프', rarity: 'SR', slot: 'neck', species: null },
  { id: 'mint_hat', name: '민트 모자', rarity: 'SSR', slot: 'head', species: null, placeholder: true },
  { id: 'berry_beret', name: '베리 베레모', rarity: 'SSR', slot: 'head', species: null, placeholder: true },
  { id: 'sage_vest', name: '세이지 조끼', rarity: 'SR', slot: 'body', species: null, placeholder: true },
]

export const findAccessoryInfo = (id: string) => ACCESSORIES.find((a) => a.id === id)

/** 착용 목록을 그리는 순서(부위 순)로 정렬 — 목록에 없는 id는 뺌 */
export function sortOutfit(ids: string[] | undefined): AccessoryInfo[] {
  const list = (ids ?? []).flatMap((id) => findAccessoryInfo(id) ?? [])
  return list.sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot))
}

export const canWear = (a: AccessoryInfo, animal: string) => a.species === null || a.species.includes(animal)
