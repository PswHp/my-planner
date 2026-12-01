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
  const now = toDateTimeStr(new Date())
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
          <span className="absolute top-3 bottom-3 left-[4px] w-px bg-line-strong" aria-hidden="true" />
          {events.map((e) => {
            const past = e.end_at < now
            const time = e.all_day ? '종일' : e.start_at.slice(0, 10) < date ? '계속' : e.start_at.slice(11)
            return (
              <li key={e.id} className="relative flex items-center gap-3">
                <span
                  className={`z-10 h-[9px] w-[9px] shrink-0 rounded-full ring-4 ring-surface ${past ? 'bg-line-strong' : 'bg-point-orange'}`}
                />
                <span className={`w-11 shrink-0 text-sm tabular-nums ${past ? 'text-ink-subtle' : 'font-medium text-ink'}`}>{time}</span>
                <button
                  onClick={() => onOpen(e)}
                  className={`min-h-10 min-w-0 flex-1 truncate rounded-[10px] px-3 text-left text-sm font-medium transition hover:brightness-[0.97] ${past ? 'opacity-70' : ''}`}
                  style={{
                    background: `color-mix(in oklab, ${COLOR_HEX[e.color]} 17%, var(--color-field))`,
                  }}
                >
                  {e.title || '제목 없음'}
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
