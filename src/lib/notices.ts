/**
 * 상단 바 알림 — 읽음 상태 · 보상 창 다시 열기
 * 알림 id에는 날짜가 들어 있어서(예: 'tasks:2026-11-30') 다음 날이 되면 새 알림이 됩니다.
 * 읽음 상태는 이 브라우저에만 저장합니다. (계정 간 동기화가 필요해지면 서버로 옮기기)
 */
const READ_KEY = 'dailumi:notices-read'

export function loadReadIds(): Set<string> {
  try {
    const list = JSON.parse(localStorage.getItem(READ_KEY) ?? '[]')
    return new Set(Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

/** 지금 받은 알림 중 읽은 것만 저장 (지난 날짜의 id는 자연스럽게 정리됨) */
export function saveReadIds(ids: Iterable<string>) {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify([...ids]))
  } catch {
    /* 저장소 사용 불가 — 이번 화면에서만 유지 */
  }
}

const OPEN_REWARD = 'dailumi:open-reward'

/** '나중에 받기'로 닫은 접속 보상 창을 다시 열기 (App이 받아서 처리) */
export const requestRewardDialog = () => window.dispatchEvent(new Event(OPEN_REWARD))

export function onRewardDialogRequest(handler: () => void) {
  window.addEventListener(OPEN_REWARD, handler)
  return () => window.removeEventListener(OPEN_REWARD, handler)
}

/**
 * 이 요청이 알림 내용(오늘 일정 · 오늘 마감 할 일 · 오늘 접속 보상)을 바꿀 수 있는지
 * - 일정 · 할 일 · 타임 블록(연결된 일정이 함께 바뀜)의 생성 · 수정 · 삭제 · 완료 · 반복 변경
 * - 오늘 접속 보상 받기
 * 조회(GET)와 그 밖의 요청(상점 · 꾸미기 등)은 알림과 무관
 */
export function affectsNotices(method: string, path: string): boolean {
  if (method === 'GET') return false
  return /^\/(events|tasks|blocks)(\/|\?|$)/.test(path) || /^\/rewards\/daily(\?|$)/.test(path)
}

const STALE = 'dailumi:notices-stale'
let staleTimer = 0

/** 알림을 다시 불러오라고 알림 버튼에 알림 — 짧은 시간에 여러 번 와도 한 번만 */
export function markNoticesStale() {
  if (staleTimer) return
  staleTimer = window.setTimeout(() => {
    staleTimer = 0
    window.dispatchEvent(new Event(STALE))
  }, 150)
}

export function onNoticesStale(handler: () => void) {
  window.addEventListener(STALE, handler)
  return () => window.removeEventListener(STALE, handler)
}
