import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PREVIEW_NOTICES, type PreviewNotice } from '../lib/preview'
import { BellIcon, CalendarIcon, CheckIcon, StarIcon } from './Icons'

const KIND_ICON: Record<PreviewNotice['kind'], { icon: ReactNode; tone: string }> = {
  event: { icon: <CalendarIcon />, tone: 'bg-point-orange-soft text-point-orange-ink' },
  task: { icon: <CheckIcon />, tone: 'bg-point-blue-soft text-point-blue-ink' },
  reward: { icon: <StarIcon />, tone: 'bg-point-purple-soft text-point-purple-ink' },
}

/**
 * 상단 바 알림 버튼 + 패널 — 지금은 UI만 (PREVIEW_NOTICES 미리보기 데이터)
 * 알림 기능을 만들면 목록을 API로 바꾸고 '모두 읽음'을 서버에 저장하세요.
 */
export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [notices, setNotices] = useState(PREVIEW_NOTICES)
  const wrapRef = useRef<HTMLDivElement>(null)
  const unread = notices.filter((n) => n.unread).length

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

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        className={`btn-ghost btn-icon relative min-h-10 rounded-full ${open ? 'bg-surface-hover text-ink' : 'text-ink-muted'}`}
        onClick={() => setOpen((o) => !o)}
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
            <p className="text-sm font-bold">
              알림{' '}
              <span className="ml-1 rounded-full bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold text-ink-subtle">미리보기</span>
            </p>
            <button
              type="button"
              className="cursor-pointer text-xs font-semibold text-brand-ink hover:underline disabled:cursor-default disabled:text-ink-subtle disabled:no-underline"
              disabled={unread === 0}
              onClick={() => setNotices((list) => list.map((n) => ({ ...n, unread: false })))}
            >
              모두 읽음
            </button>
          </div>

          {notices.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-ink-subtle">새 알림이 없어요</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {notices.map((n) => (
                <li key={n.id} className={`flex items-start gap-3 rounded-control px-2.5 py-2.5 ${n.unread ? 'bg-brand-soft/40' : ''}`}>
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-full [&>svg]:h-4 [&>svg]:w-4 ${KIND_ICON[n.kind].tone}`}
                  >
                    {KIND_ICON[n.kind].icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm leading-snug ${n.unread ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{n.text}</span>
                    <span className="mt-0.5 block text-xs text-ink-subtle">{n.time}</span>
                  </span>
                  {n.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="읽지 않음" />}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-1 border-t border-line px-2.5 pt-2 pb-1 text-center text-xs text-ink-subtle">알림 기능은 준비 중이에요</p>
        </div>
      )}
    </div>
  )
}
