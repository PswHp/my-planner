import { addDays, addMonths, isSameMonth, startOfMonth } from 'date-fns'
import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { DayBlocks, DayTasks } from '../components/CalendarDayPanels'
import { EventModal } from '../components/EventModal'
import { TaskModal } from '../components/TaskModal'
import { useDataChanged, useQuickAddDate } from '../lib/quickAdd'
import { ChevronDown, ChevronLeft, ChevronRight, RepeatIcon } from '../components/Icons'
import { MonthPickerDialog } from '../components/DateTimePicker'
import { PageHeader } from '../components/PageHeader'
import { api, COLOR_HEX, type CalendarEvent, type Task, type TimeBlock } from '../lib/api'
import { fmt, monthGridDays, parseDate, toDateStr, todayStr } from '../lib/date'
import { tasksDueOn, undatedOpenTasks } from '../lib/tasks'
import { keepChecked, useTaskToggle } from '../lib/useTaskToggle'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export default function CalendarPage() {
  const [month, setMonthState] = useState(() => startOfMonth(new Date()))
  /** 마지막으로 넘긴 방향 — 달력이 그쪽에서 밀려 들어옴 (처음에는 연출 없음) */
  const [slide, setSlide] = useState<'next' | 'prev' | null>(null)
  const [selected, setSelected] = useState(todayStr())
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [editing, setEditing] = useState<Partial<CalendarEvent> | null>(null)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [pickingMonth, setPickingMonth] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [blocks, setBlocks] = useState<TimeBlock[]>([])

  const setMonth = (next: Date) => {
    const m = startOfMonth(next)
    if (m.getTime() === month.getTime()) return
    setSlide(m > month ? 'next' : 'prev')
    setMonthState(m)
  }

  const days = useMemo(() => monthGridDays(month), [month]) // 항상 6주
  const from = toDateStr(days[0])
  const to = toDateStr(days[days.length - 1])

  const load = useCallback(() => {
    Promise.all([
      api.get<CalendarEvent[]>(`/events?from=${from}&to=${to}`),
      api.get<Task[]>(`/tasks?open=1&from=${from}&to=${to}`), // 미완료 전부 + 보이는 기간이 마감인 완료
      api.get<TimeBlock[]>(`/blocks?from=${from}&to=${to}`),
    ])
      .then(([e, t, b]) => {
        setEvents(e)
        setTasks(t)
        setBlocks(b)
        setError(null)
      })
      .catch((e) => setError(e.message))
  }, [from, to])

  useEffect(load, [load])
  const { toggle: toggleTask, checked } = useTaskToggle({ setTasks, onError: setError, reload: load })
  useDataChanged(load) // 상단 바에서 추가하면 다시 불러오기
  useQuickAddDate(selected) // 상단 바 '+ 추가'의 기준 날짜

  // 날짜별로 일정/마감 할 일 묶기 (여러 날 일정은 걸친 모든 날에 표시)
  const byDay = useMemo(() => {
    const map = new Map<string, { events: CalendarEvent[]; tasks: Task[] }>()
    const get = (d: string) => {
      if (!map.has(d)) map.set(d, { events: [], tasks: [] })
      return map.get(d)!
    }
    for (const ev of events) {
      let d = parseDate(ev.start_at)
      const end = parseDate(ev.end_at)
      while (d <= end) {
        get(toDateStr(d)).events.push(ev)
        d = addDays(d, 1)
      }
    }
    for (const t of tasks) if (t.due_date) get(t.due_date).tasks.push(t)
    return map
  }, [events, tasks])

  const selectedItems = byDay.get(selected) ?? { events: [], tasks: [] }
  const today = todayStr()

  // 선택한 날짜가 마감인 할 일만 (그 이전에 기한이 지난 할 일은 표시하지 않음)
  const dayTasks = useMemo(() => keepChecked(tasks, checked, (ts) => tasksDueOn(ts, selected)), [tasks, checked, selected])

  // 기한 없는 미완료 할 일 — 오늘을 보고 있을 때만 함께 표시
  const undatedTasks = useMemo(
    () => (selected === today ? keepChecked(tasks, checked, undatedOpenTasks) : []),
    [tasks, checked, selected, today],
  )

  // 달력을 좌우로 밀면 이전 · 다음 달로 (세로 스크롤과 구분하려고 가로 이동이 충분히 클 때만)
  const swipeFrom = useRef<{ x: number; y: number } | null>(null)
  const onSwipeStart = (e: TouchEvent) => {
    const t = e.touches[0]
    swipeFrom.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
  }
  const onSwipeEnd = (e: TouchEvent) => {
    const from = swipeFrom.current
    swipeFrom.current = null
    if (!from) return
    const t = e.changedTouches[0]
    const dx = t.clientX - from.x
    const dy = t.clientY - from.y
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    setMonth(addMonths(month, dx < 0 ? 1 : -1))
  }

  const openNew = (date: string) =>
    setEditing({
      title: '',
      start_at: `${date}T09:00`,
      end_at: `${date}T10:00`,
      all_day: 0,
      color: 'blue',
      description: '',
    })

  return (
    <div>
      <PageHeader title="일정 관리" />
      {pickingMonth && (
        <MonthPickerDialog
          value={month}
          onClose={() => setPickingMonth(false)}
          onPick={(m) => {
            setMonth(m)
            setPickingMonth(false)
          }}
        />
      )}

      {error && <p className="alert-error mb-4">{error}</p>}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        {/* 월간 그리드 */}
        <div className="card self-start overflow-hidden touch-pan-y" onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd}>
          {/* 달 이동 — 달력 카드 맨 위에 붙여서 "이 달력을 넘기는 버튼"인 게 바로 보이게 */}
          <div className="relative flex items-center justify-center gap-1 border-b border-line px-2 py-2">
            <button
              type="button"
              className="btn-ghost btn-icon min-h-9 rounded-full"
              onClick={() => setMonth(addMonths(month, -1))}
              aria-label="이전 달"
              title={`${fmt(addMonths(month, -1), 'M월')}로`}
            >
              <ChevronLeft />
            </button>
            <h2>
              {/* 누르면 연도 · 월을 골라 바로 이동 */}
              <button
                type="button"
                onClick={() => setPickingMonth(true)}
                aria-haspopup="dialog"
                aria-label={`${fmt(month, 'yyyy년 M월')}, 연도와 월 선택`}
                className="flex min-h-9 min-w-[8em] cursor-pointer items-center justify-center gap-1 rounded-full px-3 text-[17px] font-bold tracking-tight tabular-nums transition hover:bg-surface-hover"
              >
                {fmt(month, 'yyyy년 M월')}
                <span className="text-ink-muted [&>svg]:h-4 [&>svg]:w-4">
                  <ChevronDown />
                </span>
              </button>
            </h2>
            <button
              type="button"
              className="btn-ghost btn-icon min-h-9 rounded-full"
              onClick={() => setMonth(addMonths(month, 1))}
              aria-label="다음 달"
              title={`${fmt(addMonths(month, 1), 'M월')}로`}
            >
              <ChevronRight />
            </button>
            {/* 다른 달을 보고 있을 때만 — 한 번에 오늘로 돌아오기 */}
            {!isSameMonth(month, new Date()) && (
              <button
                type="button"
                className="absolute right-2 min-h-8 animate-fade-in cursor-pointer rounded-full bg-brand-soft px-3 text-xs font-semibold text-brand-ink transition hover:bg-brand hover:text-on-brand"
                onClick={() => {
                  setMonth(startOfMonth(new Date()))
                  setSelected(todayStr())
                }}
              >
                오늘
              </button>
            )}
          </div>
          <div className="grid grid-cols-7 border-b border-line bg-surface-muted text-center text-xs font-semibold text-ink-muted">
            {WEEKDAYS.map((w, i) => (
              <div key={w} className={`py-2.5 ${i === 0 ? 'text-danger' : i === 6 ? 'text-c-blue' : ''}`}>
                {w}
              </div>
            ))}
          </div>
          <div
            key={toDateStr(month)}
            className={`grid grid-cols-7 ${slide === 'next' ? 'animate-month-next' : slide === 'prev' ? 'animate-month-prev' : ''}`}
          >
            {days.map((d, idx) => {
              const ds = toDateStr(d)
              const items = byDay.get(ds)
              const shown = items?.events.slice(0, 3) ?? []
              const more = (items?.events.length ?? 0) - shown.length
              const dueCount = items?.tasks.filter((t) => !t.done).length ?? 0
              const isSelected = ds === selected
              const isToday = ds === today
              return (
                <button
                  key={ds}
                  onClick={() => setSelected(ds)}
                  onDoubleClick={() => openNew(ds)}
                  aria-pressed={isSelected}
                  aria-label={`${fmt(d, 'M월 d일 EEEE')}${items?.events.length ? `, 일정 ${items.events.length}개` : ''}${dueCount ? `, 할 일 ${dueCount}개` : ''}`}
                  className={`relative flex min-h-[72px] cursor-pointer flex-col gap-0.5 border-b border-line p-1 text-left transition duration-150 md:min-h-28 md:p-1.5 ${
                    (idx + 1) % 7 ? 'border-r' : ''
                  } ${isSelected ? 'bg-brand-soft/70 shadow-[inset_0_0_0_2px_var(--color-brand)]' : 'hover:bg-surface-hover'} ${
                    isSameMonth(d, month) ? '' : 'opacity-40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${
                        isToday ? 'bg-brand text-on-brand' : isSelected ? 'text-brand-ink' : 'text-ink'
                      }`}
                    >
                      {d.getDate()}
                    </span>
                    {dueCount > 0 && (
                      <span
                        className="flex items-center gap-0.5 rounded-full bg-brand-soft px-1.5 text-[10px] font-semibold text-brand-ink"
                        title={`마감 할 일 ${dueCount}개`}
                      >
                        ✓{dueCount}
                      </span>
                    )}
                  </div>
                  {shown.map((ev) => (
                    <div
                      key={ev.id}
                      className="truncate rounded-md px-1 py-px text-[11px] leading-4 font-medium text-white"
                      style={{ background: COLOR_HEX[ev.color] }}
                    >
                      <span className="hidden md:inline">
                        {!ev.all_day && ev.start_at.slice(0, 10) === ds ? `${ev.start_at.slice(11)} ` : ''}
                      </span>
                      {ev.title}
                    </div>
                  ))}
                  {more > 0 && <div className="px-1 text-[10px] text-ink-muted">+{more}개</div>}
                </button>
              )
            })}
          </div>
        </div>

        {/* 선택한 날짜 상세: 일정 + 할 일 */}
        <div className="h-fit space-y-4">
          <div className="card p-4">
            <h2 className="section-title mb-3">
              {fmt(parseDate(selected), 'M월 d일 (EEE)')} <span className="text-sm font-normal text-ink-muted">일정</span>
            </h2>
            {selectedItems.events.length === 0 && (
              <p className="rounded-control bg-surface-muted py-5 text-center text-sm text-ink-subtle">일정이 없습니다</p>
            )}
            <ul className="space-y-1">
              {selectedItems.events.map((ev) => (
                <li key={ev.id}>
                  <button
                    onClick={() => setEditing(ev)}
                    className="flex w-full cursor-pointer gap-3 rounded-control p-2.5 text-left transition hover:bg-surface-hover"
                  >
                    <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: COLOR_HEX[ev.color] }} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{ev.title}</span>
                      <span className="flex items-center gap-1 text-xs text-ink-muted">
                        {eventTimeLabel(ev)}
                        {ev.series_id && (
                          <span className="inline-flex items-center gap-0.5 text-brand-ink" title="반복 일정">
                            <RepeatIcon size={12} />
                            반복
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <DayBlocks date={selected} blocks={blocks.filter((b) => b.date === selected)} />

          <DayTasks date={selected} tasks={dayTasks} undated={undatedTasks} onAdded={load} onToggle={toggleTask} onOpen={setEditingTask} />
        </div>
      </div>

      {editingTask && (
        <TaskModal
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSaved={() => {
            setEditingTask(null)
            load()
          }}
        />
      )}

      {editing && (
        <EventModal
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
    </div>
  )
}

function eventTimeLabel(ev: CalendarEvent) {
  const sameDay = ev.start_at.slice(0, 10) === ev.end_at.slice(0, 10)
  if (ev.all_day) return sameDay ? '종일' : `종일 · ~${fmt(parseDate(ev.end_at), 'M/d')}`
  if (sameDay) return `${ev.start_at.slice(11)} – ${ev.end_at.slice(11)}`
  return `${ev.start_at.slice(11)} – ${fmt(parseDate(ev.end_at), 'M/d')} ${ev.end_at.slice(11)}`
}
