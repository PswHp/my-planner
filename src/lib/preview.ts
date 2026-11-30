/**
 * ⚠️ 디자인용 임시 데이터 (미리보기)
 * 동물 수집 · 성장 기능은 아직 구현되지 않았습니다.
 * 대시보드의 '나의 동물' 카드는 아래 값을 화면에 '미리보기'로만 보여주며,
 * 서버/DB에는 저장되지 않습니다. 기능을 구현하면 이 파일을 API 응답으로 대체하세요.
 */
export const PREVIEW_PET = {
  name: '코코',
  level: 12,
  exp: 320,
  expMax: 500,
} as const

/**
 * ⚠️ 알림 미리보기 (디자인용) — 알림 기능은 아직 없습니다.
 * 상단 바의 알림 버튼이 이 목록으로 배지와 패널을 그립니다. 기능을 구현하면 API 응답으로 대체하세요.
 */
export type PreviewNotice = { id: string; kind: 'event' | 'task' | 'reward'; text: string; time: string; unread: boolean }

export const PREVIEW_NOTICES: PreviewNotice[] = [
  { id: 'n1', kind: 'event', text: '30분 뒤 일정이 시작돼요: 팀 회의', time: '방금', unread: true },
  { id: 'n2', kind: 'task', text: '오늘 마감인 할 일이 2개 남았어요', time: '1시간 전', unread: true },
  { id: 'n3', kind: 'reward', text: '오늘의 보상을 받을 수 있어요', time: '오전 9:00', unread: false },
]
