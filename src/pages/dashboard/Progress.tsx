import { BarsIcon } from '../../components/Icons'
import { MOUND, PixelArt, SPROUT } from '../../components/Pixel'

/* ---------------------------------------------------------------------------
   이번 주 진행률 · 연속 달성 (실제 할 일 데이터로 계산)
--------------------------------------------------------------------------- */
export function WeekProgress({ done, total, pct }: { done: number; total: number; pct: number }) {
  return (
    <section className="card relative flex flex-col overflow-hidden p-4 sm:p-5">
      <h2 className="card-head mb-2">
        <span className="text-point-blue-ink">
          <BarsIcon />
        </span>
        <span className="truncate">이번 주 진행률</span>
      </h2>
      <p className="text-[28px] leading-none font-extrabold tracking-tight text-point-blue-ink sm:text-[32px]">{pct}%</p>
      <p className="mt-2 text-xs text-ink-muted">{total ? `완료 ${done}개 / 전체 ${total}개` : '이번 주 마감인 할 일이 없어요'}</p>
      <div
        className="progress mt-3 sm:mr-12"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="이번 주 진행률"
      >
        <span className="bg-point-blue" style={{ width: `${pct}%` }} />
      </div>
      <PixelArt sprite={SPROUT} scale={4} className="absolute right-4 bottom-4 hidden sm:block" />
    </section>
  )
}

export function Streak({ count, doneToday }: { count: number; doneToday: boolean }) {
  const message =
    count === 0 ? '오늘 할 일 하나를 완료하고 시작해봐요!' : doneToday ? '꾸준히 이어가고 있어요! 🔥' : '오늘도 완료하면 기록이 이어져요!'
  return (
    <section className="card relative flex flex-col overflow-hidden p-4 sm:p-5">
      <h2 className="card-head mb-2">
        <span aria-hidden="true">🔥</span>
        <span className="truncate">연속 달성</span>
      </h2>
      <span className="chip self-start bg-point-orange-soft px-3 py-1 text-base text-point-orange-ink">{count}일째</span>
      <p className="mt-2 text-xs leading-snug text-ink-muted sm:mr-16">{message}</p>
      <PixelArt sprite={MOUND} scale={4} className="absolute right-3 bottom-3 hidden sm:block" />
    </section>
  )
}
