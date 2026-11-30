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
