import { affectsNotices, markNoticesStale } from './notices'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** 응답 본문 전체 (예: 코인 부족 시 shortfall · diamondsNeeded) */
    public data: Record<string, unknown> = {},
  ) {
    super(message)
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event('auth:expired'))
    throw new ApiError(res.status, (data as { error?: string }).error ?? `요청 실패 (${res.status})`, data as Record<string, unknown>)
  }
  // 일정 · 할 일 · 보상이 바뀌면 상단 알림도 새로 (어느 화면에서 바꿨든 여기 한 곳에서)
  if (affectsNotices(method, path)) markNoticesStale()
  return data as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  del: (path: string, body?: unknown) => request<{ ok: true }>('DELETE', path, body),
}

// ---- 타입 ----
export interface User {
  id: string
  email: string
  name: string | null
  picture: string | null
}

/** GET /api/me — 사용자 + 지갑 + 대표 동물 · 가진 동물 · 착용 + 보호소 배지 + 오늘 접속 보상 수령 여부 */
export interface Me extends User {
  coins: number
  /** 그중 기부에 쓸 수 있는 코인 (일일 접속 보상 · 일일 상자 중복 보상) */
  donatable: number
  diamonds: number
  /** 아직 열지 않은 일일 접속 상자 */
  dailyBoxes: number
  /** SSR 동물 선택까지 누적 뽑기 횟수 */
  pity: number
  /** 가진 동물 id (N등급 4마리는 기본) */
  animals: string[]
  /** 지난주 보호소 기부 1~3위면 그 순위 (이번 주 내내 배지) */
  badge: 1 | 2 | 3 | null
  /** 대표 동물 id (src/lib/animals.ts) */
  animal: string
  /** 동물별 착용 액세서리 id { 동물 id: [액세서리 id] } */
  outfits: Record<string, string[]>
  dailyReward: { date: string; claimed: boolean }
  /** 첫 가입 환영 코인을 아직 받지 않았으면 true */
  welcomePending: boolean
}

/** GET /api/notices — 상단 바 알림 (앱을 열 때 서버가 계산) */
export type Notice =
  | { id: string; kind: 'events'; count: number; first: { title: string; time: string } | null }
  | { id: string; kind: 'tasks'; count: number }
  | { id: string; kind: 'reward' }
  | { id: string; kind: 'message'; body: string; created_at: string }

export type Rarity = 'N' | 'R' | 'SR' | 'SSR'

/** GET /api/accessories — 모은 액세서리 + 등급별 개수 */
export interface AccessoryCollection {
  owned: {
    id: string
    name: string
    rarity: Rarity
    description: string
    slot: 'neck' | 'face' | 'head'
    species: string[] | null
    acquired_at: string
  }[]
  total: number
  byRarity: Record<Rarity, { owned: number; total: number }>
  bySlot: Record<'neck' | 'face' | 'head', { owned: number; total: number }>
}

/** 지갑 · 상자 · 누적 횟수 (잔액을 바꾸는 요청의 응답) */
export interface Balance {
  coins: number
  donatable: number
  diamonds: number
  dailyBoxes: number
  pity: number
}

/** POST /api/rewards/welcome — 첫 가입 환영 코인 (계정당 1회) */
export interface WelcomeClaim {
  /** 이번 요청으로 받았으면 true (이미 받았으면 false) */
  granted: boolean
  coins: number
  balance: Balance
}

/** POST /api/rewards/daily — 첫 접속 보상 (250코인 + 일일 상자 1개) */
export interface DailyClaim {
  date: string
  alreadyClaimed: boolean
  coins: number
  totalCoins: number
  donatable: number
  dailyBoxes: number
}

/** 상자 · 뽑기에서 나온 것 (서버가 결정) */
export interface DrawResult {
  kind: 'accessory' | 'animal'
  id: string
  rarity: Rarity
  /** 이미 가지고 있어서 코인으로 바뀜 */
  duplicate: boolean
  /** 중복 보상 코인 */
  coins: number
}

/** POST /api/rewards/box — 일일 상자 열기 */
export interface BoxOpen {
  result: DrawResult & { name: string; description: string }
  balance: Balance
}

/** POST /api/shop/draw — 코인 상자 뽑기 */
export interface DrawOutcome {
  results: DrawResult[]
  dupCoins: number
  balance: Balance
}

export const COLORS = ['blue', 'orange', 'aqua', 'yellow', 'magenta', 'green', 'violet', 'red'] as const
export type Color = (typeof COLORS)[number]

export const COLOR_HEX: Record<Color, string> = {
  blue: '#2a78d6',
  orange: '#eb6834',
  aqua: '#1baf7a',
  yellow: '#eda100',
  magenta: '#e87ba4',
  green: '#008300',
  violet: '#6250d6',
  red: '#e34948',
}

export interface CalendarEvent {
  id: string
  title: string
  description: string
  start_at: string // YYYY-MM-DDTHH:mm
  end_at: string
  all_day: 0 | 1
  color: Color
  /** 반복 일정 묶음 ID (일괄 추가한 일정만) */
  series_id?: string | null
  /** 연결된 타임 블록의 카테고리 (연결된 블록이 없으면 null) */
  block_category?: Category | null
}

export interface Task {
  id: string
  title: string
  notes: string
  due_date: string | null
  priority: 0 | 1 | 2 | 3
  done: 0 | 1
  completed_at: string | null
  created_at: string
  /** 반복 할 일 묶음 ID (일괄 추가한 할 일만) */
  series_id?: string | null
}

export const CATEGORIES = ['work', 'study', 'health', 'personal', 'meeting', 'rest'] as const
export type Category = (typeof CATEGORIES)[number]

/** 카테고리 → 이름/색 (범주형 팔레트를 고정 순서로 배정) */
export const CATEGORY_INFO: Record<Category, { label: string; color: Color }> = {
  work: { label: '업무', color: 'blue' },
  study: { label: '공부', color: 'orange' },
  health: { label: '운동', color: 'aqua' },
  personal: { label: '개인', color: 'yellow' },
  meeting: { label: '미팅', color: 'magenta' },
  rest: { label: '휴식', color: 'green' },
}

export interface TimeBlock {
  id: string
  date: string
  start_min: number
  end_min: number
  title: string
  category: Category
  task_id: string | null
  /** 반복 블록 묶음 ID (일괄 추가한 블록만) */
  series_id?: string | null
  /** 연결된 일정 ID */
  event_id?: string | null
}

export interface Stats {
  completedByDay: { date: string; count: number }[]
  dueTotal: number
  dueDone: number
  openTasks: number
  overdueTasks: number
  blocksByCategory: { category: Category; minutes: number }[]
  blocksByDay: { date: string; minutes: number }[]
  eventCount: number
}
