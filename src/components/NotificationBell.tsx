import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { api, type Notice } from '../lib/api'
import { loadReadIds, markNoticesStale, onNoticesStale, requestRewardDialog, saveReadIds } from '../lib/notices'
import { SITE } from '../lib/site'
import { useToday } from '../lib/useToday'
import { useDataChanged } from '../lib/quickAdd'
import { BellIcon, CalendarIcon, CheckIcon, HeartIcon, StarIcon } from './Icons'

const KIND: Record<Notice['kind'], { icon: ReactNode; tone: string }> = {
  events: { icon: <CalendarIcon />, tone: 'bg-point-orange-soft text-point-orange-ink' },
  tasks: { icon: <CheckIcon />, tone: 'bg-point-blue-soft text-point-blue-ink' },
  reward: { icon: <StarIcon />, tone: 'bg-point-purple-soft text-point-purple-ink' },
  message: { icon: <HeartIcon />, tone: 'bg-brand-soft text-brand-ink' },
}

/** 알림 문구 (제목은 굵게) */
function noticeText(n: Notice): { body: ReactNode; sub: string } {
  switch (n.kind) {
    case 'events':
      return {
        body: (
          <>
            오늘 일정이 <b>{n.count}개</b> 있어요
          </>
        ),
        sub: n.first ? `첫 일정 ${n.first.time} · ${n.first.title}` : '모두 종일 일정이에요',
      }
    case 'tasks':
      return {
        body: (
          <>
            오늘 마감인 할 일이 <b>{n.count}개</b> 남았어요
          </>
        ),
        sub: '할 일 목록에서 확인하기',
      }
    case 'reward':
      return { body: '오늘의 접속 보상을 아직 안 받았어요', sub: '눌러서 보상 받기' }
    case 'message': {
      // created_at은 UTC 'YYYY-MM-DD HH:MM:SS' → 보는 사람의 시간대로 'M월 D일'
      const at = new Date(n.created_at.replace(' ', 'T') + 'Z')
      return { body: n.body, sub: `${SITE.nameKo} · ${at.getMonth() + 1}월 ${at.getDate()}일` }
    }
  }
}

/**
 * 상단 바 알림 버튼 + 패널
 * 알림은 서버가 계산합니다(/api/notices). 다시 불러오는 때: 앱을 처음 열 때 · 패널을 열 때 · 날짜가 바뀔 때 ·
 * 알림에 영향을 주는 변경(일정 · 할 일 · 타임 블록 · 접속 보상)이 성공했을 때(api.ts → markNoticesStale).
 * 페이지를 옮길 때는 다시 부르지 않습니다.
 */
export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [notices, setNotices] = useState<Notice[]>([])
  const [readIds, setReadIds] = useState(loadReadIds)
  const [failed, setFailed] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const load = useCallback(() => {
    api
      .get<{ notices: Notice[] }>('/notices')
      .then((r) => {
        setNotices(r.notices)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [])
  useEffect(load, [load]) // 처음 한 번
  useEffect(() => onNoticesStale(load), [load]) // 알림에 영향을 주는 변경 뒤
  useDataChanged(markNoticesStale) // 기존 데이터 변경 신호도 같은 경로로 (짧은 시간 안의 신호는 한 번으로 합침)

  // 켜 둔 채 날짜가 바뀌면 새 날의 알림으로
  const today = useToday()
  const firstDay = useRef(today)
  useEffect(() => {
    if (today !== firstDay.current) load()
  }, [today, load])

  const unread = notices.filter((n) => !readIds.has(n.id)).length

  const markRead = (ids: string[]) => {
    // 지금 알림 목록에 있는 id만 남겨서 지난 날짜 기록은 정리
    const current = new Set(notices.map((n) => n.id))
    const next = new Set([...readIds, ...ids].filter((id) => current.has(id)))
    setReadIds(next)
    saveReadIds(next)
  }

  // 바깥 클릭 · Esc로 닫기
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const go = (n: Notice) => {
    markRead([n.id])
    setOpen(false)
    if (n.kind === 'events') navigate('/calendar')
    else if (n.kind === 'tasks') navigate('/tasks')
    else if (n.kind === 'reward') requestRewardDialog()
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        className={`btn-ghost btn-icon relative min-h-10 rounded-full ${open ? 'bg-surface-hover text-ink' : 'text-ink-muted'}`}
        onClick={() => {
          if (!open) load()
          setOpen((o) => !o)
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread > 0 ? `알림 ${unread}개 읽지 않음` : '알림'}
      >
        <BellIcon />
        {unread > 0 && (
          <span
            className="absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10px] leading-none font-bold text-on-brand tabular-nums ring-2 ring-bg"
            aria-hidden="true"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="알림"
          className="absolute top-full right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] animate-pop-in rounded-card border border-line bg-surface p-1.5 shadow-pop"
        >
          <div className="flex items-center justify-between px-2.5 pt-1.5 pb-2">
            <p className="text-sm font-bold">알림</p>
            <button
              type="button"
              className="cursor-pointer text-xs font-semibold text-brand-ink hover:underline disabled:cursor-default disabled:text-ink-subtle disabled:no-underline"
              disabled={unread === 0}
              onClick={() => markRead(notices.map((n) => n.id))}
            >
              모두 읽음
            </button>
          </div>

          {failed && notices.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-ink-subtle">알림을 불러오지 못했어요</p>
          ) : notices.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-ink-subtle">새 알림이 없어요</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {notices.map((n) => {
                const isUnread = !readIds.has(n.id)
                const { body, sub } = noticeText(n)
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => go(n)}
                      className={`flex w-full cursor-pointer items-start gap-3 rounded-control px-2.5 py-2.5 text-left transition hover:bg-surface-hover ${
                        isUnread ? 'bg-brand-soft/40' : ''
                      }`}
                    >
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full [&>svg]:h-4 [&>svg]:w-4 ${KIND[n.kind].tone}`}
                      >
                        {KIND[n.kind].icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm leading-snug ${isUnread ? 'text-ink' : 'text-ink-muted'}`}>{body}</span>
                        <span className="mt-0.5 block truncate text-xs text-ink-subtle">{sub}</span>
                      </span>
                      {isUnread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="읽지 않음" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
