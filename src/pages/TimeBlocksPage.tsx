import { addDays } from 'date-fns'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { useDataChanged } from '../lib/quickAdd'
import { useSearchParams } from 'react-router'
import { EventModal } from '../components/EventModal'
import { DateField } from '../components/DateTimePicker'
import { ChevronLeft, ChevronRight, PlusIcon } from '../components/Icons'
import { BlockModal, type Draft } from '../components/BlockModal'
import { PageHeader } from '../components/PageHeader'
import { api, CATEGORIES, type CalendarEvent, type Task, type TimeBlock } from '../lib/api'
import {
  categorySummary,
  dayTimedEvents,
  defaultBlockStart,
  dragToRange,
  layoutBlocks,
  snapMin,
  SNAP,
  type DayEvent,
} from '../lib/timeline'
import { fmt, parseDate, toDateStr, todayStr } from '../lib/date'
import { DaySummary, TaskToBlock } from './blocks/SidePanels'
import { AllDayEvents, BlockItem, DragPreview, EventItem, HOUR_PX, HourLabels, NowLine, PX_PER_MIN } from './blocks/Timeline'

export default function TimeBlocksPage() {
  // 일정 관리 화면에서 넘어올 때 ?date=YYYY-MM-DD 로 그 날짜를 엶
  const [searchParams] = useSearchParams()
  const [date, setDate] = useState(() => {
    const d = searchParams.get('date')
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : todayStr()
  })
  const [blocks, setBlocks] = useState<TimeBlock[]>([])
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [drag, setDrag] = useState<{ anchor: number; current: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())
  const scrollRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  const load = useCallback(() => {
    Promise.all([
      api.get<TimeBlock[]>(`/blocks?from=${date}&to=${date}`),
      api.get<Task[]>('/tasks?open=1'), // 미완료만 씀 (완료된 연결 할 일은 BlockModal 이 따로 표시)
      api.get<CalendarEvent[]>(`/events?from=${date}&to=${date}`),
    ])
      .then(([b, t, e]) => {
        setBlocks(b)
        setTasks(t)
        setEvents(e)
        setError(null)
      })
      .catch((e) => setError(e.message))
  }, [date])
  useEffect(load, [load])
  useDataChanged(load) // 상단 바에서 추가하면 다시 불러오기

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  // 처음 열 때 오전 7시 근처로 스크롤
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 7 * HOUR_PX - 8 })
  }, [])

  const minFromPointer = (e: PointerEvent) => {
    const rect = gridRef.current!.getBoundingClientRect()
    return snapMin((e.clientY - rect.top) / PX_PER_MIN)
  }

  // 터치: 끌기는 시간표 스크롤에 양보하고(touch-pan-y), 빈 곳을 '톡' 누르면 그 시각에 1시간 블록
  // (예전엔 touch-none 이라 휴대폰에서 시간표 위를 쓸어도 스크롤이 안 되고 멈췄음)
  // 스크롤이 시작되면 브라우저가 pointercancel 을 보내서 tap 이 지워짐
  const tap = useRef<number | null>(null)

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.target !== e.currentTarget) return
    const m = Math.min(minFromPointer(e), 1440 - SNAP)
    if (e.pointerType !== 'mouse') {
      tap.current = m
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ anchor: m, current: m + SNAP * 2 })
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag) setDrag({ ...drag, current: minFromPointer(e) })
  }
  const onPointerUp = () => {
    if (tap.current !== null) {
      const start = Math.min(tap.current, 1440 - 60)
      tap.current = null
      setDraft({ date, start_min: start, end_min: start + 60, title: '', category: 'work', task_id: null })
      return
    }
    if (!drag) return
    const { start, end } = dragToRange(drag.anchor, drag.current)
    setDrag(null)
    setDraft({ date, start_min: start, end_min: end, title: '', category: 'work', task_id: null })
  }

  // 그날의 시간 일정 (종일 일정은 위쪽 띠에 따로 표시)
  const dayEvents = useMemo(() => dayTimedEvents(events, date), [events, date])
  const allDayEvents = events.filter((e) => e.all_day)
  const laid = useMemo(
    () =>
      layoutBlocks<{ start_min: number; end_min: number; block?: TimeBlock; ev?: DayEvent }>([
        ...blocks.map((b) => ({ start_min: b.start_min, end_min: b.end_min, block: b })),
        ...dayEvents.map((d) => ({ start_min: d.start_min, end_min: d.end_min, ev: d })),
      ]),
    [blocks, dayEvents],
  )
  const summary = useMemo(() => categorySummary(blocks, CATEGORIES), [blocks])
  const openTasks = tasks.filter((t) => !t.done)
  const isToday = date === todayStr()
  const nowMin = now.getHours() * 60 + now.getMinutes()

  const blockFromTask = (t: Task) => {
    const start = defaultBlockStart(isToday, nowMin)
    setDraft({ date, start_min: start, end_min: start + 60, title: t.title, category: 'work', task_id: t.id })
  }

  const shift = (days: number) => setDate(toDateStr(addDays(parseDate(date), days)))
  const dragRange = drag && { start: Math.min(drag.anchor, drag.current), end: Math.max(drag.anchor, drag.current) }

  return (
    <div>
      <PageHeader title={fmt(parseDate(date), 'M월 d일 (EEE)')} description={isToday ? '오늘의 시간 계획' : '타임 블록'}>
        <div className="flex items-center rounded-control border border-line bg-surface p-0.5 shadow-card">
          <button className="btn-ghost btn-icon min-h-9" onClick={() => shift(-1)} aria-label="이전 날">
            <ChevronLeft />
          </button>
          <button className="btn-ghost min-h-9 px-3" onClick={() => setDate(todayStr())}>
            오늘
          </button>
          <button className="btn-ghost btn-icon min-h-9" onClick={() => shift(1)} aria-label="다음 날">
            <ChevronRight />
          </button>
        </div>
        <div className="w-44">
          <DateField label="날짜 선택" value={date} onChange={setDate} />
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            const s = defaultBlockStart(isToday, nowMin)
            setDraft({ date, start_min: s, end_min: s + 60, title: '', category: 'work', task_id: null })
          }}
        >
          <PlusIcon /> 블록
        </button>
      </PageHeader>

      {error && <p className="alert-error mb-4">{error}</p>}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="card overflow-hidden">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-surface-muted px-4 py-2.5 text-xs text-ink-muted">
            <span aria-hidden="true">💡</span>빈 곳을 드래그해서 블록을 만들고, 블록을 누르면 수정합니다.
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-4 rounded-[3px] border-2 border-dashed border-ink-subtle" aria-hidden="true" />
              점선은 일정 관리의 일정이에요
            </span>
          </p>
          {allDayEvents.length > 0 && <AllDayEvents events={allDayEvents} onOpen={setEditingEvent} />}
          <div ref={scrollRef} className="h-[65vh] overflow-y-auto">
            <div className="relative flex" style={{ height: 24 * HOUR_PX }}>
              {/* 시간 눈금 */}
              <HourLabels />
              {/* 그리드 */}
              <div
                ref={gridRef}
                className="relative flex-1 cursor-crosshair touch-pan-y border-l border-line"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                  tap.current = null
                  setDrag(null)
                }}
                style={{
                  backgroundImage: `linear-gradient(to bottom, var(--color-line) 1px, transparent 1px), linear-gradient(to bottom, var(--color-surface-muted) 1px, transparent 1px)`,
                  backgroundSize: `100% ${HOUR_PX}px, 100% ${HOUR_PX / 2}px`,
                }}
              >
                {laid.map(({ block: item, lane, lanes }) =>
                  item.ev ? (
                    <EventItem key={'ev-' + item.ev.event.id} item={item.ev} lane={lane} lanes={lanes} onOpen={setEditingEvent} />
                  ) : (
                    <BlockItem key={item.block!.id} block={item.block!} lane={lane} lanes={lanes} onOpen={setDraft} />
                  ),
                )}

                {dragRange && <DragPreview start={dragRange.start} end={dragRange.end} />}

                {isToday && <NowLine nowMin={nowMin} />}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <DaySummary summary={summary} />

          <TaskToBlock tasks={openTasks} onPick={blockFromTask} />
        </div>
      </div>

      {editingEvent && (
        <EventModal
          initial={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSaved={() => {
            setEditingEvent(null)
            load()
          }}
        />
      )}

      {draft && (
        <BlockModal
          draft={draft}
          tasks={openTasks}
          onClose={() => setDraft(null)}
          onSaved={() => {
            setDraft(null)
            load()
          }}
        />
      )}
    </div>
  )
}
