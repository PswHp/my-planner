import { addDays, eachDayOfInterval, endOfMonth, endOfWeek, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { HelpIcon } from '../components/Icons'
import { api, type CalendarEvent, type Me, type Task } from '../lib/api'
import { parseDate, toDateStr, todayStr } from '../lib/date'
import { datedTasksForToday, tasksDueOn, undatedOpenTasks } from '../lib/tasks'
import { EventModal } from '../components/EventModal'
import { Guide } from '../components/Guide'
import { guideSeen, markGuideSeen } from '../lib/guide'
import { useDataChanged, useQuickAddDate } from '../lib/quickAdd'
import { Greeting } from './dashboard/Greeting'
import { PetCard } from './dashboard/PetCard'
import { TodayTasks } from './dashboard/TodayTasks'
import { MiniCalendar } from './dashboard/MiniCalendar'
import { TodaySchedule } from './dashboard/TodaySchedule'
import { WeekProgress, Streak } from './dashboard/Progress'

/**
 * 대시보드 — 기존 API(/events, /tasks)만 사용합니다.
 * '나의 동물' 카드만 디자인용 임시 데이터(PREVIEW_PET)이며, 나머지는 모두 실제 데이터입니다.
 */
/** guideReady: 다른 창(일일 보상)이 닫혀서 처음 온 사람에게 사용법 안내를 띄워도 되는지 */
export default function DashboardPage({
  user,
  guideReady,
  onUserPatch,
}: {
  user: Me
  guideReady: boolean
  /** 대표 동물 · 착용 상태가 바뀌면 */
  onUserPatch: (patch: Partial<Me>) => void
}) {
  const today = todayStr()
  const [selected, setSelected] = useState(today)
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Partial<CalendarEvent> | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)

  // 이 브라우저에서 처음이면 사용법 안내 (일일 보상 창이 닫힌 뒤)
  useEffect(() => {
    if (guideReady && !guideSeen()) setGuideOpen(true)
  }, [guideReady])

  const closeGuide = () => {
    markGuideSeen()
    setGuideOpen(false)
  }

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(month),
        end: endOfWeek(endOfMonth(month)),
      }),
    [month],
  )
  const from = toDateStr(days[0])
  const to = toDateStr(days[days.length - 1])

  const load = useCallback(() => {
    Promise.all([api.get<CalendarEvent[]>(`/events?from=${from}&to=${to}`), api.get<Task[]>('/tasks')])
      .then(([e, t]) => {
        setEvents(e)
        setTasks(t)
        setError(null)
      })
      .catch((e) => setError(e.message))
  }, [from, to])

  useEffect(load, [load])
  useDataChanged(load) // 상단 바에서 추가하면 다시 불러오기
  useQuickAddDate(selected) // 상단 바 '+ 추가'의 기준 날짜

  /** 날짜 선택 — 다른 달이면 달력도 그 달로 이동 */
  const select = (d: string) => {
    setSelected(d)
    const date = parseDate(d)
    if (!isSameMonth(date, month)) setMonth(startOfMonth(date))
  }

  // 선택한 날이 마감인 할 일만 (기한 지난 할 일은 대시보드에 표시하지 않음)
  // 오늘을 볼 때는 기한이 지난 일 · 다가오는 일도 함께, 다른 날을 볼 때는 그날 마감인 일만
  const dayTasks = useMemo(
    () => (selected === today ? datedTasksForToday(tasks, today) : tasksDueOn(tasks, selected)),
    [tasks, selected, today],
  )

  // 기한 없는 미완료 할 일 — 오늘을 보고 있을 때만 함께 표시
  const undatedTasks = useMemo(() => (selected === today ? undatedOpenTasks(tasks) : []), [tasks, selected, today])

  // 선택한 날의 일정 (여러 날 일정 포함)
  const dayEvents = useMemo(
    () =>
      events
        .filter((e) => e.start_at.slice(0, 10) <= selected && e.end_at.slice(0, 10) >= selected)
        .sort((a, b) => b.all_day - a.all_day || a.start_at.localeCompare(b.start_at)),
    [events, selected],
  )

  // 달력의 점 표시 (일정 또는 마감 할 일이 있는 날)
  const busyDays = useMemo(() => {
    const set = new Set<string>()
    for (const e of events) {
      for (let d = parseDate(e.start_at); toDateStr(d) <= e.end_at.slice(0, 10); d = addDays(d, 1)) set.add(toDateStr(d))
    }
    for (const t of tasks) if (t.due_date) set.add(t.due_date)
    return set
  }, [events, tasks])

  // 이번 주 진행률 — 이번 주(일~토)가 마감인 할 일 중 완료 비율
  const week = useMemo(() => {
    const now = new Date()
    const start = toDateStr(startOfWeek(now))
    const end = toDateStr(endOfWeek(now))
    const inWeek = tasks.filter((t) => t.due_date && t.due_date >= start && t.due_date <= end)
    const done = inWeek.filter((t) => t.done).length
    return {
      done,
      total: inWeek.length,
      pct: inWeek.length ? Math.round((done / inWeek.length) * 100) : 0,
    }
  }, [tasks])

  // 연속 달성 — 할 일을 1개 이상 완료한 날이 며칠 연속인지 (오늘 아직 없으면 어제까지 기준)
  const streak = useMemo(() => {
    const doneDays = new Set(tasks.filter((t) => t.completed_at).map((t) => t.completed_at!.slice(0, 10)))
    let d = new Date()
    const doneToday = doneDays.has(toDateStr(d))
    if (!doneToday) d = addDays(d, -1)
    let count = 0
    while (doneDays.has(toDateStr(d))) {
      count++
      d = addDays(d, -1)
    }
    return { count, doneToday }
  }, [tasks])

  return (
    <div>
      <Greeting user={user} selected={selected} today={today} onSelect={select} />

      {/* 사용법 안내 다시 보기 (처음 방문 때는 자동으로 뜸) */}
      <button type="button" className="btn-secondary mb-4" onClick={() => setGuideOpen(true)}>
        <HelpIcon /> 사용법 안내
      </button>

      {error && <p className="alert-error mb-4">{error}</p>}

      <div className="grid gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-12">
        <PetCard user={user} onUserPatch={onUserPatch} className="md:col-span-2 xl:col-span-5" />

        <TodayTasks
          className="md:col-span-2 xl:order-first xl:col-span-7"
          date={selected}
          today={today}
          tasks={dayTasks}
          undated={undatedTasks}
        />

        <MiniCalendar
          className="max-md:order-last xl:col-span-4"
          month={month}
          days={days}
          selected={selected}
          today={today}
          busyDays={busyDays}
          onMonth={(m) => setMonth(m)}
          onSelect={select}
        />

        <TodaySchedule className="xl:col-span-4" date={selected} today={today} events={dayEvents} onOpen={setEditing} />

        <div className="grid grid-cols-2 gap-4 md:grid-cols-1 md:gap-5 xl:col-span-4">
          <WeekProgress {...week} />
          <Streak {...streak} />
        </div>
      </div>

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

      {guideOpen && <Guide animal={user.animal} outfit={user.outfits[user.animal]} onClose={closeGuide} />}
    </div>
  )
}
