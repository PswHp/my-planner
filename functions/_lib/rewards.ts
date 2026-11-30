/**
 * 일일 접속 보상 설정 — 확률 · 코인 · 액세서리 목록은 이 파일에서만 바꾸면 됩니다.
 * (추첨은 서버에서만 합니다. 브라우저는 결과만 받아서 보여줍니다.)
 */
export type Rarity = 'N' | 'R' | 'SR' | 'SSR'

export const REWARD_CONFIG = {
  /** 매일 기본 지급 코인 */
  baseCoins: 10,
  /** 등급별 당첨 확률 (합계는 1이 아니어도 됨 — 비율로 계산) */
  rarityWeights: { N: 60, R: 28, SR: 10, SSR: 2 } as Record<Rarity, number>,
  /** 이미 보유한 액세서리를 다시 뽑았을 때 대신 주는 추가 코인 */
  duplicateCoins: { N: 5, R: 10, SR: 25, SSR: 50 } as Record<Rarity, number>,
  /** 기준 시간대 (날짜가 바뀌는 기준) */
  timeZone: 'Asia/Seoul',
}

/** 착용 부위 — 부위마다 하나씩 착용 (그리는 순서: 목 → 가슴 → 얼굴 → 머리) */
export type Slot = 'neck' | 'chest' | 'face' | 'head'
export const SLOTS: Slot[] = ['neck', 'chest', 'face', 'head']

export interface Accessory {
  id: string
  name: string
  rarity: Rarity
  description: string
  slot: Slot
  /** 특정 동물 전용이면 그 동물 id 목록, 범용이면 null */
  species: string[] | null
}

/**
 * 액세서리 목록 — id는 그림 파일(public/accessories/<id>.png)과 연결되므로 바꾸지 마세요.
 * 화면 쪽 목록(src/lib/accessories.ts)과 단위 테스트로 맞춰 봅니다.
 * 원본 그림: C:/my-project-assets/dailumi/accessories/<등급>/{common,species-specific}
 */
export const ACCESSORIES: Accessory[] = [
  { id: 'flower_clip', name: '꽃 핀', rarity: 'N', slot: 'head', species: null, description: '머리 위에 작은 꽃이 활짝 폈어요.' },
  { id: 'round_glasses', name: '동그란 안경', rarity: 'N', slot: 'face', species: null, description: '똑똑해 보이는 동그란 안경이에요.' },
  { id: 'square_glasses', name: '네모 안경', rarity: 'N', slot: 'face', species: null, description: '단정한 느낌의 네모 안경이에요.' },
  { id: 'sunglasses', name: '선글라스', rarity: 'N', slot: 'face', species: null, description: '햇살 좋은 날엔 선글라스!' },
  { id: 'bandana', name: '반다나', rarity: 'N', slot: 'neck', species: null, description: '목에 두른 산뜻한 반다나예요.' },
  { id: 'bow_tie', name: '나비넥타이', rarity: 'N', slot: 'neck', species: null, description: '특별한 날을 위한 나비넥타이예요.' },
  { id: 'scarf', name: '목도리', rarity: 'N', slot: 'neck', species: null, description: '포근하게 감싸주는 목도리예요.' },
  { id: 'heart_pin', name: '하트 핀', rarity: 'N', slot: 'chest', species: null, description: '마음을 담은 작은 하트 배지예요.' },
  { id: 'leaf_pin', name: '나뭇잎 핀', rarity: 'N', slot: 'chest', species: null, description: '오늘도 자라는 중! 나뭇잎 배지예요.' },
  { id: 'star_pin', name: '별 핀', rarity: 'N', slot: 'chest', species: null, description: '반짝반짝 빛나는 별 배지예요.' },
]

/** 이 동물이 착용할 수 있는지 (범용이거나 전용 목록에 있으면) */
export const canWear = (a: Accessory, animal: string) => a.species === null || a.species.includes(animal)

/** 지금 시각의 기준 시간대 날짜 'YYYY-MM-DD' */
export function rewardDate(now = new Date()): string {
  // en-CA 형식은 YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: REWARD_CONFIG.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** 0 이상 1 미만의 암호학적 난수 */
function random(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32
}

/** 등급을 가중치로 뽑고, 그 등급의 액세서리 중 하나를 고름 */
export function drawAccessory(): Accessory {
  const weights = Object.entries(REWARD_CONFIG.rarityWeights).filter(([r, w]) => w > 0 && ACCESSORIES.some((a) => a.rarity === r)) as [
    Rarity,
    number,
  ][]
  const total = weights.reduce((s, [, w]) => s + w, 0)
  let roll = random() * total
  let rarity = weights[weights.length - 1][0]
  for (const [r, w] of weights) {
    if (roll < w) {
      rarity = r
      break
    }
    roll -= w
  }
  const pool = ACCESSORIES.filter((a) => a.rarity === rarity)
  return pool[Math.floor(random() * pool.length)]
}

export const findAccessory = (id: string) => ACCESSORIES.find((a) => a.id === id)
