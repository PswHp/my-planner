import { addMonths, isSameMonth } from 'date-fns'
import { CalendarIcon, ChevronLeft, ChevronRight } from '../../components/Icons'
import { fmt, toDateStr } from '../../lib/date'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
/** 다른 달 날짜 · 채움 칸 — 날짜 버튼(h-9 + my-0.5)과 같은 높이 */
const BLANK = 'my-0.5 h-9'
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
  onToday,
  framed = true,
}: {
  className?: string
  month: Date
  days: Date[]
  selected: string
  today: string
  busyDays: Set<string>
  onMonth: (m: Date) => void
  onSelect: (d: string) => void
  /** 오늘로 돌아가기 */
  onToday: () => void
  /** false면 카드 틀 없이 (달력 + 일정 묶음 카드 안에서) */
  framed?: boolean
}) {
  const onTodayView = selected === today && isSameMonth(month, new Date())
  return (
    <section className={`${framed ? 'card p-5' : ''} ${className}`}>
      <h2 className="card-head">
        <CalendarIcon />
        {fmt(month, 'yyyy년 M월')}
        <span className="ml-auto flex items-center">
          <button className="btn-ghost btn-sm mr-1 min-h-8 rounded-full px-3 text-xs" onClick={onToday} disabled={onTodayView}>
            오늘
          </button>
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
          if (!isSameMonth(d, month)) return <div key={ds} className={BLANK} />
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
        {/* 달마다 4~6주라 카드 높이가 바뀌지 않도록 항상 6주(42칸)로 채움 */}
        {Array.from({ length: Math.max(0, 42 - days.length) }, (_, i) => (
          <div key={`pad-${i}`} className={BLANK} />
        ))}
      </div>
    </section>
  )
}
