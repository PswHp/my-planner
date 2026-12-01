import { displayName } from '../../components/UserBadge'
import { type User } from '../../lib/api'

/* ---------------------------------------------------------------------------
   인사말 (날짜는 아래 달력에서 고름)
--------------------------------------------------------------------------- */
function greetingFor(hour: number) {
  if (hour >= 5 && hour < 11) return '좋은 아침이에요'
  if (hour >= 11 && hour < 17) return '좋은 오후예요'
  if (hour >= 17 && hour < 22) return '좋은 저녁이에요'
  return '편안한 밤이에요'
}

export function Greeting({ user }: { user: User }) {
  return (
    <header className="mb-5 md:mb-6">
      <h1 className="text-[22px] font-extrabold tracking-tight md:text-[26px]">
        {greetingFor(new Date().getHours())}, {displayName(user)}님! <span aria-hidden="true">👋</span>
      </h1>
      <p className="mt-1 text-sm text-ink-muted">오늘도 계획한 일들을 하나씩 완성해볼까요?</p>
    </header>
  )
}
