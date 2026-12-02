import { addDays, eachDayOfInterval, endOfMonth, endOfWeek, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { HelpIcon } from '../components/Icons'
import { api, type CalendarEvent, type Me, type Task } from '../lib/api'
import { parseDate, toDateStr } from '../lib/date'
import { keepChecked, useTaskToggle } from '../lib/useTaskToggle'
import { useToday } from '../lib/useToday'
import { datedTasksForToday, tasksDueOn, undatedOpenTasks } from '../lib/tasks'
import { EventModal } from '../components/EventModal'
import { TaskModal } from '../components/TaskModal'
import { Guide } from '../components/Guide'
import { WelcomeBonus } from '../components/WelcomeBonus'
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
  const today = useToday()
  const [selected, setSelected] = useState(today)
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const lastToday = useRef(today)
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  // 연속 달성 — 할 일을 1개 이상 완료한 날이 며칠 연속인지 (오늘 아직 없으면 어제까지 기준, /api/tasks/streak)
  const [streak, setStreak] = useState({ count: 0, doneToday: false })
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Partial<CalendarEvent> | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  // 이 브라우저에서 처음이면 사용법 안내 (일일 보상 창이 닫힌 뒤)
  useEffect(() => {
    if (guideReady && !guideSeen()) setGuideOpen(true)
  }, [guideReady])

  const closeGuide = () => {
    markGuideSeen()
    setGuideOpen(false)
  }

  // 첫 가입 환영 코인 — 일일 보상 → 사용법 안내가 끝난 뒤에 (받기 전에 닫으면 다음 방문 때 다시)
  const [welcomeHidden, setWelcomeHidden] = useState(false)
  const showWelcome = user.welcomePending && guideReady && !guideOpen && guideSeen() && !welcomeHidden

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

  // 할 일: 미완료 전부(지난 · 다가오는 · 기한 없음) + 마감이 (보이는 달력 ∪ 이번 주)인 완료
  //  → 오늘 끝낸 일 · 이번 주 진행률 · 달력 점 표시를 예전처럼 계산. 연속 달성은 완료 이력 전체가 필요해 서버에서 계산
  const weekStart = toDateStr(startOfWeek(parseDate(today)))
  const weekEnd = toDateStr(endOfWeek(parseDate(today)))
  const taskFrom = from < weekStart ? from : weekStart
  const taskTo = to > weekEnd ? to : weekEnd
  const load = useCallback(() => {
    Promise.all([
      api.get<CalendarEvent[]>(`/events?from=${from}&to=${to}`),
      api.get<Task[]>(`/tasks?open=1&from=${taskFrom}&to=${taskTo}`),
      api.get<{ count: number; doneToday: boolean }>(`/tasks/streak?today=${today}`),
    ])
      .then(([e, t, s]) => {
        setEvents(e)
        setTasks(t)
        setStreak(s)
        setError(null)
      })
      .catch((e) => setError(e.message))
  }, [from, to, taskFrom, taskTo, today])

  useEffect(load, [load])
  useDataChanged(load) // 상단 바에서 추가하면 다시 불러오기

  // 켜 둔 채 날짜가 바뀌면: 어제(그때의 오늘)를 보고 있었으면 새 오늘로 옮기고 다시 불러옴
  // (안 옮기면 '오늘이 아닌 날'로 취급돼 기한 없는 할 일 · 지난 할 일이 숨겨짐)
  useEffect(() => {
    const prev = lastToday.current
    if (prev === today) return
    lastToday.current = today
    if (selected === prev) {
      setSelected(today)
      setMonth(startOfMonth(parseDate(today)))
    }
    load()
  }, [today, selected, load])
  useQuickAddDate(selected) // 상단 바 '+ 추가'의 기준 날짜

  /** 날짜 선택 — 다른 달이면 달력도 그 달로 이동 */
  const select = (d: string) => {
    setSelected(d)
    const date = parseDate(d)
    if (!isSameMonth(date, month)) setMonth(startOfMonth(date))
  }

  // 오늘의 할 일 카드는 달력에서 고른 날과 관계없이 항상 오늘 기준
  // 기한 지난 일 → 오늘 마감 → 다가오는 일 → 오늘 끝낸 일
  // 여기서 체크한 일은 목록에서 빠지지 않고 줄 그은 채 남음 (연속 달성은 서버가 계산하므로 저장 뒤 다시 받아옴)
  const refreshStreak = useCallback(async () => {
    setStreak(await api.get<{ count: number; doneToday: boolean }>(`/tasks/streak?today=${today}`))
  }, [today])
  const { toggle: toggleTask, checked } = useTaskToggle({ setTasks, onError: setError, reload: load, afterSave: refreshStreak })
  const dayTasks = useMemo(() => keepChecked(tasks, checked, (ts) => datedTasksForToday(ts, today)), [tasks, checked, today])
  // 기한 없는 미완료 할 일 — 항상 함께 표시
  const undatedTasks = useMemo(() => keepChecked(tasks, checked, undatedOpenTasks), [tasks, checked])
  // 다른 날을 골랐을 때 일정 칸에 '이날 마감 할 일 N개'로만 알려 줌 (할 일 카드는 항상 오늘 기준)
  const selectedDueCount = useMemo(() => (selected === today ? 0 : tasksDueOn(tasks, selected).length), [tasks, selected, today])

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

  return (
    <div>
      <Greeting user={user} />

      {/* 사용법 안내 다시 보기 (처음 방문 때는 자동으로 뜸) */}
      <button type="button" className="btn-secondary mb-4" onClick={() => setGuideOpen(true)}>
        <HelpIcon /> 사용법 안내
      </button>

      {error && <p className="alert-error mb-4">{error}</p>}

      <div className="grid gap-4 md:gap-5 xl:grid-cols-12">
        {/* 달력 + 그날 일정 — 날짜를 고르면 바로 옆에 그날 일정이 보이도록 한 카드로 묶음 (메인 기능이라 맨 위) */}
        <section
          className="card grid overflow-hidden p-0 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:col-span-12"
          aria-label="달력과 일정"
        >
          <MiniCalendar
            framed={false}
            className="p-5 md:border-r md:border-line"
            month={month}
            days={days}
            selected={selected}
            today={today}
            busyDays={busyDays}
            onMonth={(m) => setMonth(m)}
            onSelect={select}
            onToday={() => select(today)}
          />
          <TodaySchedule
            framed={false}
            className="border-t border-line p-5 md:border-t-0"
            date={selected}
            today={today}
            events={dayEvents}
            onOpen={setEditing}
            dueTasks={selectedDueCount}
          />
        </section>

        <TodayTasks
          className="xl:col-span-7"
          date={today}
          today={today}
          tasks={dayTasks}
          undated={undatedTasks}
          onToggle={toggleTask}
          onOpen={setEditingTask}
        />

        <div className="grid content-start gap-4 md:gap-5 xl:col-span-5">
          <PetCard user={user} onUserPatch={onUserPatch} />
          <div className="grid grid-cols-2 gap-4 md:gap-5">
            <WeekProgress {...week} />
            <Streak {...streak} />
          </div>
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

      {guideOpen && <Guide animal={user.animal} outfit={user.outfits[user.animal]} onClose={closeGuide} />}

      {showWelcome && (
        <WelcomeBonus
          animal={user.animal}
          outfit={user.outfits[user.animal]}
          onDone={(balance) => onUserPatch({ ...balance, welcomePending: false })}
          onLater={() => setWelcomeHidden(true)}
        />
      )}
    </div>
  )
}
