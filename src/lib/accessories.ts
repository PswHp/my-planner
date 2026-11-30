import type { Rarity } from './api'

/**
 * 액세서리 목록 (화면용) — 서버 목록은 functions/_lib/rewards.ts (단위 테스트가 두 목록이 같은지 확인)
 * 그림:
 *  - public/accessories/<id>.webp      동물 그림과 같은 영역 · 크기(208×256)의 투명 캔버스에 착용 위치대로 그린 것 → 동물 위에 그대로 겹침
 *  - public/accessories/icons/<id>.webp 아이템만 잘라 96×96 정사각에 맞춘 것 (목록 · 보상 화면용)
 */
export type Slot = 'neck' | 'face' | 'head'

/** 착용 부위 — 이 순서대로 겹쳐 그림 (뒤에 있을수록 위) */
export const SLOTS: Slot[] = ['neck', 'face', 'head']
export const SLOT_LABEL: Record<Slot, string> = { head: '머리', face: '얼굴', neck: '목' }

/** 화면에 보여주는 부위 순서 (위에서 아래로) */
export const SLOT_DISPLAY: Slot[] = ['head', 'face', 'neck']

export interface AccessoryInfo {
  id: string
  name: string
  rarity: Rarity
  slot: Slot
  /** 특정 동물 전용이면 동물 id 목록, 범용이면 null */
  species: string[] | null
  /** ⚠️ 임시 그림 — 실제 그림이 오면 같은 id 파일을 덮어쓰고 이 표시만 지우면 됨 */
  placeholder?: boolean
  /** 이벤트 보상 전용 — 뽑기에 안 나옴 (서버 pool: false) */
  event?: boolean
}

export const ACCESSORIES: AccessoryInfo[] = [
  { id: 'round_glasses', name: '둥근 안경', rarity: 'N', slot: 'face', species: null },
  { id: 'square_glasses', name: '사각 안경', rarity: 'N', slot: 'face', species: null },
  { id: 'leaf_pin', name: '나뭇잎 핀', rarity: 'N', slot: 'neck', species: null },
  { id: 'bow_tie', name: '나비넥타이', rarity: 'N', slot: 'neck', species: null },
  { id: 'star_pin', name: '별 핀', rarity: 'R', slot: 'neck', species: null },
  { id: 'heart_pin', name: '하트 핀', rarity: 'R', slot: 'neck', species: null },
  { id: 'flower_clip', name: '꽃핀', rarity: 'R', slot: 'head', species: null },
  { id: 'bandana', name: '반다나', rarity: 'R', slot: 'neck', species: null },
  { id: 'sunglasses', name: '선글라스', rarity: 'SR', slot: 'face', species: null },
  { id: 'scarf', name: '스카프', rarity: 'SR', slot: 'neck', species: null },
  // 2026-11-30 추가 (원본 폴더 기준 등급 · 부위 · 전용)
  { id: 'berry_ribbon', name: '베리 리본', rarity: 'N', slot: 'head', species: null },
  { id: 'sprout_clip', name: '새싹 핀', rarity: 'N', slot: 'head', species: null },
  { id: 'peach_cheek_stickers', name: '복숭아 볼 스티커', rarity: 'N', slot: 'face', species: null },
  { id: 'acorn_pin', name: '도토리 핀', rarity: 'N', slot: 'neck', species: null },
  { id: 'denim_baseball_cap', name: '데님 야구모자', rarity: 'N', slot: 'head', species: ['dog'] },
  { id: 'ivory_sailor_cap', name: '아이보리 세일러 모자', rarity: 'N', slot: 'head', species: ['penguin'] },
  { id: 'lilac_cloche', name: '라일락 클로슈', rarity: 'N', slot: 'head', species: ['rabbit'] },
  { id: 'moss_flat_cap', name: '이끼색 헌팅캡', rarity: 'N', slot: 'head', species: ['fox'] },
  { id: 'mustard_bucket_hat', name: '머스터드 버킷햇', rarity: 'N', slot: 'head', species: ['bear'] },
  { id: 'peach_newsboy_cap', name: '복숭아 뉴스보이캡', rarity: 'N', slot: 'head', species: ['hamster'] },
  { id: 'terracotta_beret', name: '테라코타 베레모', rarity: 'N', slot: 'head', species: ['cat'] },
  { id: 'daisy_crown', name: '데이지 화관', rarity: 'R', slot: 'head', species: null },
  { id: 'gold_half_rim_glasses', name: '금테 반무테 안경', rarity: 'R', slot: 'face', species: null },
  { id: 'moon_pendant', name: '달 펜던트', rarity: 'R', slot: 'neck', species: null },
  { id: 'strawberry_brooch', name: '딸기 브로치', rarity: 'R', slot: 'neck', species: null },
  { id: 'tea_cup_brooch', name: '찻잔 브로치', rarity: 'R', slot: 'neck', species: null },
  { id: 'butterfly_headpiece', name: '나비 머리장식', rarity: 'SR', slot: 'head', species: null },
  { id: 'santa_hat', name: '산타 모자', rarity: 'SR', slot: 'head', species: null },
  { id: 'star_wizard_hat', name: '별 마법사 모자', rarity: 'SR', slot: 'head', species: null },
  { id: 'masquerade_mask', name: '가면무도회 가면', rarity: 'SR', slot: 'face', species: null },
  { id: 'starlight_glasses', name: '별빛 안경', rarity: 'SR', slot: 'face', species: null },
  { id: 'compass_brooch', name: '나침반 브로치', rarity: 'SR', slot: 'neck', species: null },
  { id: 'royal_cravat', name: '로열 크라바트', rarity: 'SR', slot: 'neck', species: null },
  { id: 'deep_gingham_bucket_hat', name: '진한 깅엄 버킷햇', rarity: 'SR', slot: 'head', species: ['hamster'] },
  { id: 'flared_charcoal_bucket_hat', name: '차콜 플레어 버킷햇', rarity: 'SR', slot: 'head', species: ['hamster'] },
  { id: 'gingham_bucket_hat', name: '깅엄 버킷햇', rarity: 'SR', slot: 'head', species: ['hamster'] },
  { id: 'retro_trucker_cap', name: '레트로 트러커 캡', rarity: 'SR', slot: 'head', species: ['dog'] },
  { id: 'striped_city_beanie', name: '줄무늬 시티 비니', rarity: 'SR', slot: 'head', species: ['penguin'] },
  { id: 'aurora_crown', name: '오로라 왕관', rarity: 'SSR', slot: 'head', species: null },
  { id: 'celestial_monocle', name: '천체 외알 안경', rarity: 'SSR', slot: 'face', species: null },
  { id: 'constellation_necklace', name: '별자리 목걸이', rarity: 'SSR', slot: 'neck', species: null },
  { id: 'imperial_collar', name: '황실 칼라', rarity: 'SSR', slot: 'neck', species: null },
  { id: 'phoenix_brooch', name: '불사조 브로치', rarity: 'SSR', slot: 'neck', species: null },
  // 이벤트 보상 — 뽑기에 안 나옴 (보호소 공동 목표)
  { id: 'blue_tag_collar', name: '파란 이름표 목걸이', rarity: 'N', slot: 'neck', species: null, event: true },
]

export const findAccessoryInfo = (id: string) => ACCESSORIES.find((a) => a.id === id)

/** 착용 목록을 그리는 순서(부위 순)로 정렬 — 목록에 없는 id는 뺌 */
export function sortOutfit(ids: string[] | undefined): AccessoryInfo[] {
  const list = (ids ?? []).flatMap((id) => findAccessoryInfo(id) ?? [])
  return list.sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot))
}

export const canWear = (a: AccessoryInfo, animal: string) => a.species === null || a.species.includes(animal)
