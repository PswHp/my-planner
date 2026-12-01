import { CATEGORY_INFO, COLOR_HEX, type Category, type Task } from '../../lib/api'
import { fmt, formatDuration, parseDate } from '../../lib/date'

/** 하루 요약 — 카테고리별 계획 시간 */
export function DaySummary({ summary }: { summary: { category: Category; minutes: number }[] }) {
  const total = summary.reduce((s, x) => s + x.minutes, 0)
  return (
    <div className="card p-4">
      <h2 className="section-title mb-3 flex items-baseline justify-between">
        하루 요약 <span className="text-sm font-normal text-ink-muted">{formatDuration(total)}</span>
      </h2>
      {summary.length === 0 ? (
        <p className="rounded-control bg-surface-muted py-5 text-center text-sm text-ink-subtle">계획한 블록이 없습니다</p>
      ) : (
        <ul className="space-y-2">
          {summary.map((s) => (
            <li key={s.category} className="flex items-center gap-2 text-sm">
              <span className="h-3 w-3 rounded-full" style={{ background: COLOR_HEX[CATEGORY_INFO[s.category].color] }} />
              <span className="flex-1">{CATEGORY_INFO[s.category].label}</span>
              <span className="text-ink-muted tabular-nums">{formatDuration(s.minutes)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** 할 일 → 블록 — 누르면 그 할 일에 연결된 블록을 만듦 */
export function TaskToBlock({ tasks, onPick }: { tasks: Task[]; onPick: (t: Task) => void }) {
  return (
    <div className="card p-4">
      <h2 className="section-title mb-1">할 일 → 블록</h2>
      <p className="mb-3 text-xs text-ink-muted">할 일을 누르면 그 할 일에 연결된 블록을 만듭니다.</p>
      {tasks.length === 0 ? (
        <p className="rounded-control bg-surface-muted py-5 text-center text-sm text-ink-subtle">남은 할 일이 없습니다</p>
      ) : (
        <ul className="max-h-72 space-y-1 overflow-y-auto">
          {tasks.map((t) => (
            <li key={t.id}>
              <button
                onClick={() => onPick(t)}
                className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-control px-2 py-2 text-left text-sm transition hover:bg-surface-hover"
              >
                <span className="text-ink-subtle">＋</span>
                <span className="flex-1 truncate">{t.title}</span>
                {t.due_date && <span className="text-xs text-ink-subtle">{fmt(parseDate(t.due_date), 'M/d')}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
