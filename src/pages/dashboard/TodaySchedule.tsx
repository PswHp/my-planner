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
}: {
  className?: string
  date: string
  today: string
  events: CalendarEvent[]
  onOpen: (e: CalendarEvent) => void
}) {
  const now = toDateTimeStr(new Date())
  const label = date === today ? '오늘의 일정' : `${fmt(parseDate(date), 'M월 d일')} 일정`

  return (
    <section className={`card flex flex-col p-5 ${className}`}>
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

      <Link to="/calendar" className="mt-auto self-end pt-3 text-xs font-semibold text-brand-ink hover:underline">
        일정 관리로 이동 →
      </Link>
    </section>
  )
}
