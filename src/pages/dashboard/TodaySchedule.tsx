import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CalendarIcon } from '../../components/Icons'
import { FLOWER, PixelArt } from '../../components/Pixel'
import { COLOR_HEX, type CalendarEvent } from '../../lib/api'
import { fmt, parseDate, toDateTimeStr } from '../../lib/date'
import { Empty } from './Empty'

/* ---------------------------------------------------------------------------
   오늘의 일정 (타임라인)
--------------------------------------------------------------------------- */
export function TodaySchedule({
  className = '',
  date,
  today,
  events,
  onOpen,
  framed = true,
  dueTasks = 0,
}: {
  className?: string
  date: string
  today: string
  events: CalendarEvent[]
  onOpen: (e: CalendarEvent) => void
  /** false면 카드 틀 없이 (달력 + 일정 묶음 카드 안에서) */
  framed?: boolean
  /** 다른 날을 볼 때 그날 마감인 할 일 개수 (0이면 표시 안 함) */
  dueTasks?: number
}) {
  // 30초마다 다시 그려서 '진행 중' 강조와 지난 일정 표시가 시간에 맞게 바뀜
  const [now, setNow] = useState(() => toDateTimeStr(new Date()))
  useEffect(() => {
    const id = window.setInterval(() => setNow(toDateTimeStr(new Date())), 30_000)
    return () => window.clearInterval(id)
  }, [])
  const label = date === today ? '오늘의 일정' : `${fmt(parseDate(date), 'M월 d일')} 일정`

  return (
    <section className={`flex flex-col ${framed ? 'card p-5' : ''} ${className}`}>
      <h2 className="card-head">
        <span className="text-point-orange-ink">
          <CalendarIcon />
        </span>
        {label}
      </h2>

      {events.length === 0 ? (
        <Empty sprite={<PixelArt sprite={FLOWER} scale={4} />} text="등록된 일정이 없어요." />
      ) : (
        <ol className="relative max-h-80 space-y-1.5 overflow-y-auto">
          <span className="absolute top-3 bottom-3 left-[10px] w-px bg-line-strong" aria-hidden="true" />
          {events.map((e) => {
            const past = e.end_at < now
            // 지금 진행 중 (종일 일정 제외) — 빨간 둥근 테두리로 감쌈
            const current = !e.all_day && e.start_at <= now && now < e.end_at
            const time = e.all_day ? '종일' : e.start_at.slice(0, 10) < date ? '계속' : e.start_at.slice(11)
            // 끝나는 시간 — 그날 끝나면 시각, 다음 날 이후에 끝나면 끝나는 날짜 (종일 일정은 표시 안 함)
            const end = e.all_day ? null : e.end_at.slice(0, 10) > date ? fmt(parseDate(e.end_at.slice(0, 10)), 'M/d') : e.end_at.slice(11)
            return (
              <li
                key={e.id}
                className={`relative flex items-center gap-3 rounded-[12px] border-2 px-1 py-0.5 ${current ? 'border-danger' : 'border-transparent'}`}
                aria-current={current ? 'time' : undefined}
              >
                <span
                  className={`z-10 h-[9px] w-[9px] shrink-0 rounded-full ring-4 ring-surface ${past ? 'bg-line-strong' : 'bg-point-orange'}`}
                />
                <span className={`flex w-11 shrink-0 flex-col tabular-nums ${past ? 'text-ink-muted' : 'text-ink'}`}>
                  <span className={`text-sm leading-tight ${past ? '' : 'font-medium'}`}>{time}</span>
                  {end && (
                    <span className="text-xs leading-tight font-medium">
                      <span className="sr-only">끝 </span>~{end}
                    </span>
                  )}
                </span>
                <button
                  onClick={() => onOpen(e)}
                  className={`min-h-10 min-w-0 flex-1 rounded-[10px] px-3 py-1.5 text-left text-sm font-medium transition hover:brightness-[0.97] ${past ? 'opacity-70' : ''}`}
                  style={{
                    background: `color-mix(in oklab, ${COLOR_HEX[e.color]} 17%, var(--color-field))`,
                  }}
                >
                  <span className="block truncate">
                    {current && <span className="sr-only">진행 중: </span>}
                    {e.title || '제목 없음'}
                  </span>
                  {/* 메모 — 제목 아래 작게 한 줄 (길면 말줄임, 전체는 수정 창에서) */}
                  {e.description && (
                    <span className="mt-0.5 block truncate text-xs font-normal text-ink-muted" title={e.description}>
                      {e.description}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ol>
      )}

      {dueTasks > 0 && (
        <Link
          to="/tasks"
          className="mt-3 flex items-center gap-2 rounded-control bg-surface-muted px-3 py-2 text-xs font-semibold text-ink-muted transition hover:bg-surface-hover"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-point-blue" aria-hidden="true" />
          이날 마감 할 일 {dueTasks}개<span className="ml-auto text-brand-ink">할 일 보기 →</span>
        </Link>
      )}

      <Link to="/calendar" className="mt-auto self-end pt-3 text-xs font-semibold text-brand-ink hover:underline">
        일정 관리로 이동 →
      </Link>
    </section>
  )
}
