/**
 * 액세서리 목록 · 날짜 기준 — 확률과 보상 코인은 gacha.ts
 * (추첨은 서버에서만 합니다. 브라우저는 결과만 받아서 보여줍니다.)
 */
export type Rarity = 'N' | 'R' | 'SR' | 'SSR'
export const RARITIES: Rarity[] = ['N', 'R', 'SR', 'SSR']

/** 기준 시간대 (날짜 · 주가 바뀌는 기준) */
export const TIME_ZONE = 'Asia/Seoul'

/** 착용 부위 — 부위마다 하나씩 착용 (그리는 순서: 몸 → 목 → 가슴 → 얼굴 → 머리) */
export type Slot = 'body' | 'neck' | 'chest' | 'face' | 'head'
export const SLOTS: Slot[] = ['body', 'neck', 'chest', 'face', 'head']

export interface Accessory {
  id: string
  name: string
  rarity: Rarity
  description: string
  slot: Slot
  /** 특정 동물 전용이면 그 동물 id 하나만 든 목록, 범용이면 null */
  species: string[] | null
  /** 뽑기(일일 상자 · 코인 상자)에서 나오는지 — false면 이벤트 보상 전용 */
  pool: boolean
}

/**
 * 액세서리 목록 — id는 그림 파일(public/accessories/<id>.webp)과 사용자 보유 기록에 연결되므로 바꾸지 마세요.
 * 그림만 바꿀 때는 같은 id로 파일을 덮어쓰면 됩니다. 화면 쪽 목록(src/lib/accessories.ts)과 단위 테스트로 맞춰 봅니다.
 * 원본 그림: C:/my-project-assets/dailumi/accessories/<등급>/{common,species-specific}/<부위>
 */
export const ACCESSORIES: Accessory[] = [
  // N
  {
    id: 'round_glasses',
    name: '둥근 안경',
    rarity: 'N',
    slot: 'face',
    species: null,
    pool: true,
    description: '똑똑해 보이는 동그란 안경이에요.',
  },
  {
    id: 'square_glasses',
    name: '사각 안경',
    rarity: 'N',
    slot: 'face',
    species: null,
    pool: true,
    description: '단정한 느낌의 네모 안경이에요.',
  },
  {
    id: 'leaf_pin',
    name: '나뭇잎 핀',
    rarity: 'N',
    slot: 'chest',
    species: null,
    pool: true,
    description: '오늘도 자라는 중! 나뭇잎 배지예요.',
  },
  {
    id: 'bow_tie',
    name: '나비넥타이',
    rarity: 'N',
    slot: 'neck',
    species: null,
    pool: true,
    description: '특별한 날을 위한 나비넥타이예요.',
  },
  // R
  { id: 'star_pin', name: '별 핀', rarity: 'R', slot: 'chest', species: null, pool: true, description: '반짝반짝 빛나는 별 배지예요.' },
  {
    id: 'heart_pin',
    name: '하트 핀',
    rarity: 'R',
    slot: 'chest',
    species: null,
    pool: true,
    description: '마음을 담은 작은 하트 배지예요.',
  },
  {
    id: 'flower_clip',
    name: '꽃핀',
    rarity: 'R',
    slot: 'head',
    species: null,
    pool: true,
    description: '머리 위에 작은 꽃이 활짝 폈어요.',
  },
  { id: 'bandana', name: '반다나', rarity: 'R', slot: 'neck', species: null, pool: true, description: '목에 두른 산뜻한 반다나예요.' },
  // SR
  { id: 'sunglasses', name: '선글라스', rarity: 'SR', slot: 'face', species: null, pool: true, description: '햇살 좋은 날엔 선글라스!' },
  { id: 'scarf', name: '스카프', rarity: 'SR', slot: 'neck', species: null, pool: true, description: '포근하게 감싸주는 스카프예요.' },
  // SSR (⚠️ 임시 그림)
  { id: 'mint_hat', name: '민트 모자', rarity: 'SSR', slot: 'head', species: null, pool: true, description: '상큼한 민트색 모자예요.' },
  {
    id: 'berry_beret',
    name: '베리 베레모',
    rarity: 'SSR',
    slot: 'head',
    species: null,
    pool: true,
    description: '달콤한 베리색 베레모예요.',
  },
  // 이벤트 보상 (보호소 공동 목표, ⚠️ 임시 그림)
  {
    id: 'sage_vest',
    name: '세이지 조끼',
    rarity: 'SR',
    slot: 'body',
    species: null,
    pool: false,
    description: '보호소 공동 목표를 함께 이룬 친구에게 주는 조끼예요.',
  },
]

export const findAccessory = (id: string) => ACCESSORIES.find((a) => a.id === id)

/** 이 동물이 착용할 수 있는지 (범용이거나 그 동물 전용이면) */
export const canWear = (a: Accessory, animal: string) => a.species === null || a.species.includes(animal)

/** 지금 시각의 기준 시간대 날짜 'YYYY-MM-DD' */
export function rewardDate(now = new Date()): string {
  // en-CA 형식은 YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
