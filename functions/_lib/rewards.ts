/**
 * 액세서리 목록 · 날짜 기준 — 확률과 보상 코인은 gacha.ts
 * (추첨은 서버에서만 합니다. 브라우저는 결과만 받아서 보여줍니다.)
 */
export type Rarity = 'N' | 'R' | 'SR' | 'SSR'
export const RARITIES: Rarity[] = ['N', 'R', 'SR', 'SSR']

/** 기준 시간대 (날짜 · 주가 바뀌는 기준) */
export const TIME_ZONE = 'Asia/Seoul'

/** 착용 부위 — 부위마다 하나씩 착용 (그리는 순서: 목 → 얼굴 → 머리) */
export type Slot = 'neck' | 'face' | 'head'
export const SLOTS: Slot[] = ['neck', 'face', 'head']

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
    slot: 'neck',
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
  { id: 'star_pin', name: '별 핀', rarity: 'R', slot: 'neck', species: null, pool: true, description: '반짝반짝 빛나는 별 배지예요.' },
  {
    id: 'heart_pin',
    name: '하트 핀',
    rarity: 'R',
    slot: 'neck',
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
  // 2026-11-30 추가 (원본 폴더 기준 등급 · 부위 · 전용)
  { id: 'berry_ribbon', name: '베리 리본', rarity: 'N', slot: 'head', species: null, pool: true, description: '달콤한 베리색 리본이에요.' },
  {
    id: 'sprout_clip',
    name: '새싹 핀',
    rarity: 'N',
    slot: 'head',
    species: null,
    pool: true,
    description: '머리 위에서 쑥쑥 자라는 새싹 핀이에요.',
  },
  {
    id: 'peach_cheek_stickers',
    name: '복숭아 볼 스티커',
    rarity: 'N',
    slot: 'face',
    species: null,
    pool: true,
    description: '양 볼에 콕! 발그레한 복숭아빛 스티커예요.',
  },
  {
    id: 'acorn_pin',
    name: '도토리 핀',
    rarity: 'N',
    slot: 'neck',
    species: null,
    pool: true,
    description: '가을 숲에서 주운 도토리 배지예요.',
  },
  {
    id: 'denim_baseball_cap',
    name: '데님 야구모자',
    rarity: 'N',
    slot: 'head',
    species: ['dog'],
    pool: true,
    description: '산책 좋아하는 강아지를 위한 데님 모자예요.',
  },
  {
    id: 'ivory_sailor_cap',
    name: '아이보리 세일러 모자',
    rarity: 'N',
    slot: 'head',
    species: ['penguin'],
    pool: true,
    description: '바다를 사랑하는 펭귄의 세일러 모자예요.',
  },
  {
    id: 'lilac_cloche',
    name: '라일락 클로슈',
    rarity: 'N',
    slot: 'head',
    species: ['rabbit'],
    pool: true,
    description: '토끼 귀가 쏙 나오는 라일락색 모자예요.',
  },
  {
    id: 'moss_flat_cap',
    name: '이끼색 헌팅캡',
    rarity: 'N',
    slot: 'head',
    species: ['fox'],
    pool: true,
    description: '숲속 여우의 멋을 살려 주는 헌팅캡이에요.',
  },
  {
    id: 'mustard_bucket_hat',
    name: '머스터드 버킷햇',
    rarity: 'N',
    slot: 'head',
    species: ['bear'],
    pool: true,
    description: '곰에게 꼭 맞는 포근한 머스터드색 모자예요.',
  },
  {
    id: 'peach_newsboy_cap',
    name: '복숭아 뉴스보이캡',
    rarity: 'N',
    slot: 'head',
    species: ['hamster'],
    pool: true,
    description: '햄스터에게 딱 맞는 동글동글 모자예요.',
  },
  {
    id: 'terracotta_beret',
    name: '테라코타 베레모',
    rarity: 'N',
    slot: 'head',
    species: ['cat'],
    pool: true,
    description: '고양이 귀 사이에 쏙 들어가는 베레모예요.',
  },
  {
    id: 'daisy_crown',
    name: '데이지 화관',
    rarity: 'R',
    slot: 'head',
    species: null,
    pool: true,
    description: '들판의 데이지로 엮은 화관이에요.',
  },
  {
    id: 'gold_half_rim_glasses',
    name: '금테 반무테 안경',
    rarity: 'R',
    slot: 'face',
    species: null,
    pool: true,
    description: '지적인 분위기의 금테 안경이에요.',
  },
  {
    id: 'moon_pendant',
    name: '달 펜던트',
    rarity: 'R',
    slot: 'neck',
    species: null,
    pool: true,
    description: '은은한 달빛을 담은 펜던트예요.',
  },
  {
    id: 'strawberry_brooch',
    name: '딸기 브로치',
    rarity: 'R',
    slot: 'neck',
    species: null,
    pool: true,
    description: '새콤달콤 딸기 모양 브로치예요.',
  },
  {
    id: 'tea_cup_brooch',
    name: '찻잔 브로치',
    rarity: 'R',
    slot: 'neck',
    species: null,
    pool: true,
    description: '오후의 티타임을 닮은 찻잔 브로치예요.',
  },
  {
    id: 'butterfly_headpiece',
    name: '나비 머리장식',
    rarity: 'SR',
    slot: 'head',
    species: null,
    pool: true,
    description: '팔랑이는 나비가 내려앉은 머리장식이에요.',
  },
  {
    id: 'santa_hat',
    name: '산타 모자',
    rarity: 'SR',
    slot: 'head',
    species: null,
    pool: true,
    description: '선물을 나눠 주고 싶어지는 산타 모자예요.',
  },
  {
    id: 'star_wizard_hat',
    name: '별 마법사 모자',
    rarity: 'SR',
    slot: 'head',
    species: null,
    pool: true,
    description: '별이 쏟아지는 마법사 모자예요.',
  },
  {
    id: 'masquerade_mask',
    name: '가면무도회 가면',
    rarity: 'SR',
    slot: 'face',
    species: null,
    pool: true,
    description: '신비로운 밤을 위한 가면이에요.',
  },
  {
    id: 'starlight_glasses',
    name: '별빛 안경',
    rarity: 'SR',
    slot: 'face',
    species: null,
    pool: true,
    description: '별빛이 반짝이는 안경이에요.',
  },
  {
    id: 'compass_brooch',
    name: '나침반 브로치',
    rarity: 'SR',
    slot: 'neck',
    species: null,
    pool: true,
    description: '어디로든 길을 찾아 주는 나침반 브로치예요.',
  },
  {
    id: 'royal_cravat',
    name: '로열 크라바트',
    rarity: 'SR',
    slot: 'neck',
    species: null,
    pool: true,
    description: '왕실 무도회에 어울리는 크라바트예요.',
  },
  {
    id: 'deep_gingham_bucket_hat',
    name: '진한 깅엄 버킷햇',
    rarity: 'SR',
    slot: 'head',
    species: ['hamster'],
    pool: true,
    description: '진한 체크무늬가 멋스러운 햄스터 모자예요.',
  },
  {
    id: 'flared_charcoal_bucket_hat',
    name: '차콜 플레어 버킷햇',
    rarity: 'SR',
    slot: 'head',
    species: ['hamster'],
    pool: true,
    description: '챙이 넓게 퍼진 차콜색 햄스터 모자예요.',
  },
  {
    id: 'gingham_bucket_hat',
    name: '깅엄 버킷햇',
    rarity: 'SR',
    slot: 'head',
    species: ['hamster'],
    pool: true,
    description: '산뜻한 체크무늬 햄스터 모자예요.',
  },
  {
    id: 'retro_trucker_cap',
    name: '레트로 트러커 캡',
    rarity: 'SR',
    slot: 'head',
    species: ['dog'],
    pool: true,
    description: '여행 좋아하는 강아지의 레트로 모자예요.',
  },
  {
    id: 'striped_city_beanie',
    name: '줄무늬 시티 비니',
    rarity: 'SR',
    slot: 'head',
    species: ['penguin'],
    pool: true,
    description: '도시를 걷는 펭귄의 줄무늬 비니예요.',
  },
  {
    id: 'aurora_crown',
    name: '오로라 왕관',
    rarity: 'SSR',
    slot: 'head',
    species: null,
    pool: true,
    description: '밤하늘의 오로라를 담은 왕관이에요.',
  },
  {
    id: 'celestial_monocle',
    name: '천체 외알 안경',
    rarity: 'SSR',
    slot: 'face',
    species: null,
    pool: true,
    description: '별의 움직임까지 보이는 신비한 외알 안경이에요.',
  },
  {
    id: 'constellation_necklace',
    name: '별자리 목걸이',
    rarity: 'SSR',
    slot: 'neck',
    species: null,
    pool: true,
    description: '별자리를 이어 만든 반짝이는 목걸이예요.',
  },
  {
    id: 'imperial_collar',
    name: '황실 칼라',
    rarity: 'SSR',
    slot: 'neck',
    species: null,
    pool: true,
    description: '황실의 위엄이 느껴지는 칼라예요.',
  },
  {
    id: 'phoenix_brooch',
    name: '불사조 브로치',
    rarity: 'SSR',
    slot: 'neck',
    species: null,
    pool: true,
    description: '불꽃처럼 빛나는 불사조 브로치예요.',
  },
  // 이벤트 보상 — 뽑기에 안 나옴 (보호소 공동 목표)
  {
    id: 'blue_tag_collar',
    name: '파란 이름표 목걸이',
    rarity: 'N',
    slot: 'neck',
    species: null,
    pool: false,
    description: '보호소 공동 목표를 함께 이룬 친구에게 주는 이름표 목걸이예요.',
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
