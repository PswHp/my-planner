import { type ReactNode } from 'react'
import { Link } from 'react-router'
import { ClipboardIcon } from '../../components/Icons'
import { PixelArt, SPROUT } from '../../components/Pixel'
import { type Task } from '../../lib/api'
import { fmt, parseDate } from '../../lib/date'
import { dueLabel } from '../../lib/tasks'
import { useDragScroll } from '../../lib/dragScroll'
import { Empty } from './Empty'

/* ---------------------------------------------------------------------------
   오늘의 할 일
--------------------------------------------------------------------------- */
const DUE_TONE = {
  overdue: 'bg-danger text-on-danger',
  today: 'bg-danger-soft text-danger',
  soon: 'bg-point-orange-soft text-point-orange-ink',
  later: 'bg-point-blue-soft text-point-blue-ink',
} as const

/**
 * 할 일 목록 한 칸 — 남은 높이를 채우고 넘치면 따로 스크롤 (마우스로 끌어도 스크롤)
 * basis-0 이라 항목이 늘어도 카드 크기는 그대로
 * overscroll-contain 은 마우스일 때만 — 터치에서 켜면 목록 끝에서 손가락으로 쓸 때 화면 스크롤이 멈춤
 */
function TaskPane({ title, dot, count, children }: { title: string; dot: string; count: number; children: ReactNode }) {
  const scroll = useDragScroll<HTMLDivElement>()
  return (
    <div className="flex min-w-0 flex-1 basis-0 flex-col">
      <p className="mb-1.5 flex shrink-0 items-center gap-1.5 text-xs font-semibold text-ink-subtle">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
        {title}
        <span className="tabular-nums">{count}</span>
      </p>
      <div className="relative -mx-1.5 min-h-0 flex-1">
        <div
          ref={scroll.ref}
          {...scroll.props}
          className={`h-full overflow-y-auto px-1.5 pointer-fine:overscroll-contain select-none ${
            scroll.more.up || scroll.more.down ? (scroll.dragging ? 'cursor-grabbing' : 'cursor-grab') : ''
          }`}
        >
          <ul className="space-y-1">{children}</ul>
        </div>
        {/* 위 · 아래에 더 있으면 흐리게 표시 */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-surface to-transparent transition-opacity ${scroll.more.up ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden="true"
        />
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-surface to-transparent transition-opacity ${scroll.more.down ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden="true"
        />
      </div>
    </div>
  )
}

/**
 * 완료 체크박스 — 둥근 네모 칸, 누르면 브랜드색으로 차오르고 체크 표시가 그려짐
 * 눌리는 범위는 칸보다 넉넉하게(-m-1.5 p-1.5) 잡아 손가락으로도 쉽게 누를 수 있게 함
 */
function CheckBox({ checked, title, onToggle }: { checked: boolean; title: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={`${title} 완료`}
      onClick={onToggle}
      // 목록을 끌어서 스크롤하는 동작과 섞이지 않도록
      onPointerDown={(e) => e.stopPropagation()}
      className="group -m-1.5 shrink-0 cursor-pointer rounded-lg p-1.5 focus-visible:outline-2 focus-visible:outline-brand"
    >
      <span
        className={`grid h-5 w-5 place-items-center rounded-md border-2 transition duration-200 group-active:scale-90 motion-reduce:transition-none ${
          checked
            ? 'border-brand bg-brand text-on-brand'
            : 'border-line-strong bg-surface group-hover:border-brand group-hover:bg-brand-soft'
        }`}
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <path
            d="M3.5 8.5l3 3 6-6.5"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="16"
            strokeDashoffset={checked ? 0 : 16}
            className="transition-[stroke-dashoffset] delay-75 duration-200 motion-reduce:transition-none"
          />
        </svg>
      </span>
    </button>
  )
}

/** 완료된 할 일 오른쪽 표시 */
const DoneBadge = () => (
  <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-ink">완료</span>
)

export function TodayTasks({
  className = '',
  date,
  today,
  tasks,
  undated,
  onToggle,
}: {
  className?: string
  date: string
  today: string
  tasks: Task[]
  /** 기한 없는 미완료 할 일 (오늘일 때만) */
  undated: Task[]
  /** 체크박스를 눌러 완료 · 되돌리기 */
  onToggle: (t: Task) => void
}) {
  const isToday = date === today
  const done = tasks.filter((t) => t.done).length
  const undatedOpen = undated.filter((t) => !t.done).length
  const remaining = tasks.length - done + undatedOpen
  const label = isToday ? '오늘의 할 일' : `${fmt(parseDate(date), 'M월 d일')} 할 일`

  return (
    <section className={`card flex h-[28rem] flex-col p-5 sm:h-[22rem] xl:h-auto ${className}`}>
      <h2 className="card-head">
        <span className="text-point-blue-ink">
          <ClipboardIcon />
        </span>
        {label}
        {isToday && <span className="text-sm font-medium text-ink-subtle tabular-nums">{fmt(parseDate(date), 'M월 d일 (EEE)')}</span>}
        <span className="ml-auto text-sm font-bold text-brand-ink">
          {isToday ? (remaining > 0 ? `${remaining}개 남음` : '모두 완료!') : `${done} / ${tasks.length} 완료`}
        </span>
      </h2>

      {tasks.length === 0 && undated.length === 0 ? (
        <Empty sprite={<PixelArt sprite={SPROUT} scale={3} />} text="할 일이 없어요. 여유로운 하루를 보내세요!" />
      ) : (
        // 기한 있음 / 기한 없음 두 칸 — 넓으면 좌우, 좁으면(휴대폰) 위아래. 각자 스크롤해서 둘 다 항상 보임
        <div className="flex min-h-[12rem] flex-1 basis-0 flex-col sm:flex-row">
          {tasks.length > 0 && (
            <TaskPane title="기한 있음" dot="bg-point-blue" count={tasks.length - done}>
              {tasks.map((t) => {
                const due = t.done ? null : dueLabel(t.due_date!, today)
                return (
                  <li
                    key={t.id}
                    className={`flex min-h-10 items-center gap-2.5 rounded-[10px] border px-3 py-2 text-sm ${t.done ? 'border-transparent' : 'border-line bg-field'}`}
                  >
                    <CheckBox checked={!!t.done} title={t.title} onToggle={() => onToggle(t)} />
                    <span
                      className={`line-clamp-2 min-w-0 flex-1 leading-snug transition-colors ${t.done ? 'text-ink-subtle line-through decoration-2' : ''}`}
                    >
                      {t.title}
                    </span>
                    {due ? (
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${DUE_TONE[due.tone]}`}
                      >
                        {due.text}
                      </span>
                    ) : (
                      <DoneBadge />
                    )}
                  </li>
                )
              })}
            </TaskPane>
          )}

          {tasks.length > 0 && undated.length > 0 && (
            <div className="my-2.5 h-px shrink-0 bg-line sm:mx-4 sm:my-0 sm:h-auto sm:w-px" aria-hidden="true" />
          )}

          {undated.length > 0 && (
            <TaskPane title="기한 없음" dot="bg-point-purple" count={undatedOpen}>
              {undated.map((t) => (
                <li
                  key={t.id}
                  className={`flex min-h-10 items-center gap-2.5 rounded-[10px] border px-3 py-2 text-sm ${t.done ? 'border-transparent' : 'border-dashed border-line-strong'}`}
                >
                  <CheckBox checked={!!t.done} title={t.title} onToggle={() => onToggle(t)} />
                  <span
                    className={`line-clamp-2 min-w-0 flex-1 leading-snug transition-colors ${t.done ? 'text-ink-subtle line-through decoration-2' : ''}`}
                  >
                    {t.title}
                  </span>
                  {t.done ? (
                    <DoneBadge />
                  ) : (
                    <span className="shrink-0 rounded-full bg-point-purple-soft px-2 py-0.5 text-[11px] font-semibold text-point-purple-ink">
                      기한 없음
                    </span>
                  )}
                </li>
              ))}
            </TaskPane>
          )}
        </div>
      )}

      <Link to="/tasks" className="mt-auto self-end pt-3 text-xs font-semibold text-brand-ink hover:underline">
        할 일 전체 보기 →
      </Link>
    </section>
  )
}
