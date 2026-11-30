import { addMonths, isSameMonth } from 'date-fns'
import { CalendarIcon, ChevronLeft, ChevronRight } from '../../components/Icons'
import { fmt, toDateStr } from '../../lib/date'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
/* ---------------------------------------------------------------------------
   월간 캘린더 (작게)
--------------------------------------------------------------------------- */
export function MiniCalendar({
  className = '',
  month,
  days,
  selected,
  today,
  busyDays,
  onMonth,
  onSelect,
}: {
  className?: string
  month: Date
  days: Date[]
  selected: string
  today: string
  busyDays: Set<string>
  onMonth: (m: Date) => void
  onSelect: (d: string) => void
}) {
  return (
    <section className={`card p-5 ${className}`}>
      <h2 className="card-head">
        <CalendarIcon />
        {fmt(month, 'yyyy년 M월')}
        <span className="ml-auto flex">
          <button
            className="btn-ghost btn-icon btn-sm min-h-8 rounded-full"
            onClick={() => onMonth(addMonths(month, -1))}
            aria-label="이전 달"
          >
            <ChevronLeft />
          </button>
          <button
            className="btn-ghost btn-icon btn-sm min-h-8 rounded-full"
            onClick={() => onMonth(addMonths(month, 1))}
            aria-label="다음 달"
          >
            <ChevronRight />
          </button>
        </span>
      </h2>

      <div className="grid grid-cols-7 text-center text-xs font-semibold">
        {WEEKDAYS.map((w, i) => (
          <div key={w} className={`pb-2 ${i === 0 ? 'text-sunday' : 'text-ink-muted'}`}>
            {w}
          </div>
        ))}
        {days.map((d, i) => {
          const ds = toDateStr(d)
          if (!isSameMonth(d, month)) return <div key={ds} />
          const isSel = ds === selected
          const isToday = ds === today
          return (
            <button
              key={ds}
              onClick={() => onSelect(ds)}
              aria-label={fmt(d, 'M월 d일 (EEE)')}
              aria-pressed={isSel}
              className={`relative mx-auto my-0.5 grid h-9 w-9 place-items-center rounded-full text-sm transition ${
                isSel
                  ? 'bg-brand font-bold text-on-brand shadow-raised'
                  : isToday
                    ? 'font-bold text-brand-ink ring-2 ring-brand-accent ring-inset hover:bg-brand-soft'
                    : `font-medium hover:bg-surface-hover ${i % 7 === 0 ? 'text-sunday' : 'text-ink'}`
              }`}
            >
              {d.getDate()}
              {busyDays.has(ds) && (
                <span
                  className={`absolute bottom-1 h-1 w-1 rounded-full ${isSel ? 'bg-on-brand' : 'bg-brand-accent'}`}
                  aria-hidden="true"
                />
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
