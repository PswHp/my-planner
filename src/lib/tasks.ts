import type { Task } from './api'

/** 그날이 마감인 할 일 — 안 한 일 먼저, 같으면 우선순위 높은 순 (기한이 지난 할 일은 넣지 않음) */
export const tasksDueOn = (tasks: Task[], date: string) =>
  tasks.filter((t) => t.due_date === date).sort((a, b) => a.done - b.done || b.priority - a.priority)

/** 기한 없는 미완료 할 일 — 우선순위 높은 순 */
export const undatedOpenTasks = (tasks: Task[]) => tasks.filter((t) => !t.due_date && !t.done).sort((a, b) => b.priority - a.priority)

/**
 * 대시보드에서 '오늘'을 볼 때의 기한 있는 할 일
 * 기한 지난 미완료(오래된 순) → 오늘 마감 미완료(우선순위 순) → 다가오는 미완료(가까운 날짜 순, 같은 날은 우선순위 순)
 * → 오늘 마감인데 완료한 일 (오늘 해낸 일은 보이도록)
 */
export function datedTasksForToday(tasks: Task[], today: string): Task[] {
  const open = tasks.filter((t) => t.due_date && !t.done)
  const byDateThenPriority = (a: Task, b: Task) => a.due_date!.localeCompare(b.due_date!) || b.priority - a.priority
  return [
    ...open.filter((t) => t.due_date! < today).sort(byDateThenPriority),
    ...open.filter((t) => t.due_date === today).sort((a, b) => b.priority - a.priority),
    ...open.filter((t) => t.due_date! > today).sort(byDateThenPriority),
    ...tasks.filter((t) => t.due_date === today && t.done).sort((a, b) => b.priority - a.priority),
  ]
}

/** 마감까지 남은 날 표시 — '3일 지남' · '오늘까지' · '내일까지' · '12월 3일까지' */
export function dueLabel(due: string, today: string): { text: string; tone: 'overdue' | 'today' | 'soon' | 'later' } {
  const days = Math.round((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
  if (days < 0) return { text: `${-days}일 지남`, tone: 'overdue' }
  if (days === 0) return { text: '오늘까지', tone: 'today' }
  if (days === 1) return { text: '내일까지', tone: 'soon' }
  const [, m, d] = due.split('-').map(Number)
  return { text: `${m}월 ${d}일까지`, tone: days <= 7 ? 'soon' : 'later' }
}

/** 할 일 우선순위 표시 (0 없음 ~ 3 높음) */
export const PRIORITY: Record<number, { label: string; className: string }> = {
  0: { label: '없음', className: '' },
  1: { label: '낮음', className: 'bg-surface-muted text-ink-muted' },
  2: { label: '보통', className: 'bg-warning-soft text-warning' },
  3: { label: '높음', className: 'bg-danger-soft text-danger' },
}
