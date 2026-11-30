import { addDays } from 'date-fns'
import { displayName } from '../../components/Layout'
import { CalendarIcon, ChevronLeft, ChevronRight } from '../../components/Icons'
import { type User } from '../../lib/api'
import { fmt, parseDate, toDateStr } from '../../lib/date'

/* ---------------------------------------------------------------------------
   인사말 + 날짜 선택
--------------------------------------------------------------------------- */
function greetingFor(hour: number) {
  if (hour >= 5 && hour < 11) return '좋은 아침이에요'
  if (hour >= 11 && hour < 17) return '좋은 오후예요'
  if (hour >= 17 && hour < 22) return '좋은 저녁이에요'
  return '편안한 밤이에요'
}

export function Greeting({
  user,
  selected,
  today,
  onSelect,
}: {
  user: User
  selected: string
  today: string
  onSelect: (d: string) => void
}) {
  const shift = (n: number) => onSelect(toDateStr(addDays(parseDate(selected), n)))
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:mb-6">
      <div className="min-w-0">
        <h1 className="text-[22px] font-extrabold tracking-tight md:text-[26px]">
          {greetingFor(new Date().getHours())}, {displayName(user)}님! <span aria-hidden="true">👋</span>
        </h1>
        <p className="mt-1 text-sm text-ink-muted">오늘도 계획한 일들을 하나씩 완성해볼까요?</p>
      </div>

      {/* 날짜 이동 — 날짜가 바뀌어도 크기가 변하지 않도록 고정 너비 + '오늘' 버튼은 항상 같은 자리 */}
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <div className="flex min-w-0 flex-1 items-center justify-between rounded-full border border-line bg-field p-1 shadow-card sm:flex-none">
          <button className="btn-ghost btn-icon min-h-9 rounded-full" onClick={() => shift(-1)} aria-label="이전 날">
            <ChevronLeft />
          </button>
          <span
            className="flex min-h-9 items-center justify-center gap-2 px-1 text-[15px] font-semibold tabular-nums sm:w-[13.5rem]"
            aria-live="polite"
          >
            <span className="text-brand">
              <CalendarIcon />
            </span>
            {fmt(parseDate(selected), 'yyyy년 M월 d일 (EEE)')}
          </span>
          <button className="btn-ghost btn-icon min-h-9 rounded-full" onClick={() => shift(1)} aria-label="다음 날">
            <ChevronRight />
          </button>
        </div>
        <button
          className="btn-secondary h-11 shrink-0 rounded-full px-4 shadow-card"
          onClick={() => onSelect(today)}
          disabled={selected === today}
          title="오늘로 이동"
        >
          오늘
        </button>
      </div>
    </header>
  )
}
