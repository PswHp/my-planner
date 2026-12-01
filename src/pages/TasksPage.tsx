import { addDays } from 'date-fns'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useDataChanged } from '../lib/quickAdd'
import { DeleteDialog } from '../components/SeriesDialogs'
import { DateField } from '../components/DateTimePicker'
import { RepeatIcon, TrashIcon } from '../components/Icons'
import { PageHeader } from '../components/PageHeader'
import { TaskModal } from '../components/TaskModal'
import { api, type Task } from '../lib/api'
import { fmt, parseDate, toDateStr, toDateTimeStr, todayStr } from '../lib/date'
import { PRIORITY } from '../lib/tasks'
import { useToday } from '../lib/useToday'

type Filter = 'all' | 'active' | 'done'
/** 완료 이력 한 번에 불러오는 개수 */
const DONE_PAGE = 50
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'active', label: '진행 중' },
  { key: 'done', label: '완료' },
]

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<Task | null>(null)
  const [deleting, setDeleting] = useState<Task | null>(null)
  const [error, setError] = useState<string | null>(null)

  const today = useToday()
  // 완료 이력 — '완료' 탭을 처음 열 때 불러오고 '더 보기'로 이어서 (null = 아직 안 불러옴)
  const [doneTasks, setDoneTasks] = useState<Task[] | null>(null)
  const [doneMore, setDoneMore] = useState(false)
  const [doneLoading, setDoneLoading] = useState(false)
  const doneLoaded = doneTasks !== null

  /** 완료 이력 한 쪽 (reset: 처음부터 다시) */
  const loadDone = useCallback((after: Task | null) => {
    setDoneLoading(true)
    const cursor = after ? `&before=${encodeURIComponent(after.completed_at ?? '')}&beforeId=${encodeURIComponent(after.id)}` : ''
    api
      .get<Task[]>(`/tasks?done=1&limit=${DONE_PAGE}${cursor}`)
      .then((page) => {
        setDoneTasks((prev) => (after && prev ? [...prev, ...page] : page))
        setDoneMore(page.length === DONE_PAGE)
        setError(null)
      })
      .catch((e) => setError(e.message))
      .finally(() => setDoneLoading(false))
  }, [])

  // 진행 중 · 전체 탭: 미완료 전부 + 오늘 이후 마감 · 기한 없는 완료 항목 (기한이 지난 완료 항목은 '완료' 탭에서만 보임)
  const load = useCallback(() => {
    api
      .get<Task[]>(`/tasks?open=1&undated=1&from=${today}&to=9999-12-31`)
      .then((t) => {
        setTasks(t)
        setError(null)
      })
      .catch((e) => setError(e.message))
    if (doneLoaded) loadDone(null)
  }, [today, doneLoaded, loadDone])
  useEffect(load, [load])
  useDataChanged(load) // 상단 바에서 추가하면 다시 불러오기

  useEffect(() => {
    if (filter === 'done' && !doneLoaded) loadDone(null)
  }, [filter, doneLoaded, loadDone])

  const toggle = async (t: Task) => {
    const done = !t.done
    const completed_at = done ? toDateTimeStr(new Date()) : null
    const updated: Task = { ...t, done: (done ? 1 : 0) as Task['done'], completed_at }
    // 진행 중 · 전체 목록과 완료 이력 둘 다 바로 반영 (완료 탭에서 되돌린 항목은 진행 중 목록에 없을 수 있음)
    setTasks((ts) => (ts.some((x) => x.id === t.id) ? ts.map((x) => (x.id === t.id ? updated : x)) : [...ts, updated]))
    setDoneTasks((ds) => (ds === null ? ds : done ? [updated, ...ds.filter((x) => x.id !== t.id)] : ds.filter((x) => x.id !== t.id)))
    try {
      await api.patch(`/tasks/${t.id}`, { done, completed_at })
    } catch (e) {
      setError((e as Error).message)
      load()
    }
  }

  const groups = useMemo(() => {
    const visible = tasks.filter((t) => {
      if (filter === 'active') return !t.done
      if (filter === 'done') return !!t.done
      return true
    })
    if (filter === 'done') return doneTasks === null ? [] : [{ title: '완료한 할 일', items: doneTasks }] // 서버가 최근 완료 순으로 줌
    const tomorrow = toDateStr(addDays(new Date(), 1))
    const buckets = [
      // always: 할 일이 없어도 항상 보이는 묶음
      {
        title: '오늘',
        items: [] as Task[],
        always: true,
        empty: '오늘 마감인 할 일이 없어요',
        test: (t: Task) => t.due_date === today,
      },
      {
        title: '기한 지남',
        items: [] as Task[],
        always: true,
        empty: '밀린 일이 없어요. 잘 하고 있어요!',
        test: (t: Task) => !t.done && !!t.due_date && t.due_date < today,
      },
      { title: '내일', items: [] as Task[], test: (t: Task) => t.due_date === tomorrow },
      { title: '남은 일', items: [] as Task[], test: (t: Task) => !!t.due_date && t.due_date > tomorrow },
      { title: '기한 없음', items: [] as Task[], test: (t: Task) => !t.due_date },
    ]
    // 어느 묶음에도 해당하지 않는 할 일(기한이 지난 완료 항목)은 '완료' 탭에서만 보입니다
    for (const t of visible) buckets.find((b) => b.test(t))?.items.push(t)
    return buckets.filter((b) => b.items.length > 0 || ('always' in b && b.always))
  }, [tasks, doneTasks, filter, today])

  const openCount = tasks.filter((t) => !t.done).length

  return (
    <div>
      <PageHeader title="할 일" description={openCount > 0 ? `남은 할 일 ${openCount}개` : '모든 할 일을 끝냈어요'} />

      <QuickAdd onAdded={load} />

      <div className="segmented mt-5 mb-5" role="tablist" aria-label="할 일 필터">
        {FILTERS.map((f) => (
          <button key={f.key} role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      {error && <p className="alert-error mb-4">{error}</p>}

      {filter === 'done' && !doneLoaded && <p className="py-10 text-center text-sm text-ink-subtle">불러오는 중…</p>}

      {groups.length === 0 && (filter !== 'done' || doneLoaded) && (
        <div className="card py-14 text-center">
          <p className="text-2xl" aria-hidden="true">
            🌱
          </p>
          <p className="mt-2 text-sm text-ink-muted">할 일이 없습니다</p>
        </div>
      )}

      <div className="space-y-5">
        {groups.map((g) => (
          <section key={g.title}>
            <h2
              className={`mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold ${g.title === '기한 지남' ? 'text-danger' : 'text-ink-muted'}`}
            >
              {g.title}
              <span className="rounded-full bg-surface-sunken px-1.5 py-px text-[11px] font-medium text-ink-muted">{g.items.length}</span>
            </h2>
            {g.items.length === 0 && 'empty' in g ? (
              <p className="card px-4 py-3.5 text-sm text-ink-subtle">{g.empty}</p>
            ) : (
              <ul className="card divide-y divide-line overflow-hidden">
                {g.items.map((t) => (
                  <li key={t.id} className="flex items-start gap-3 px-4 py-3.5 transition hover:bg-surface-muted">
                    {/* 기한 지난 항목은 완료 체크 없음 (모든 항목 오른쪽에 삭제 버튼) */}
                    {g.title !== '기한 지남' && (
                      <input
                        type="checkbox"
                        checked={!!t.done}
                        onChange={() => toggle(t)}
                        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-brand"
                        aria-label={`${t.title} 완료`}
                      />
                    )}
                    <button className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => setEditing(t)}>
                      <span className={`block text-sm ${t.done ? 'text-ink-subtle line-through' : ''}`}>{t.title}</span>
                      {(t.notes || t.due_date || t.priority > 0) && (
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                          {t.priority > 0 && (
                            <span className={`rounded-full px-2 py-px font-medium ${PRIORITY[t.priority].className}`}>
                              {PRIORITY[t.priority].label}
                            </span>
                          )}
                          {t.due_date && (
                            <span className={!t.done && t.due_date < today ? 'text-danger' : ''}>
                              {fmt(parseDate(t.due_date), 'M월 d일 (EEE)')}
                            </span>
                          )}
                          {t.series_id && (
                            <span className="inline-flex items-center gap-0.5 text-brand-ink">
                              <RepeatIcon size={12} />
                              반복
                            </span>
                          )}
                          {t.notes && <span className="truncate">{t.notes}</span>}
                        </span>
                      )}
                    </button>
                    <button
                      className="btn-danger btn-icon -my-1.5 -mr-2 min-h-9 shrink-0 rounded-full"
                      onClick={() => setDeleting(t)}
                      aria-label={`${t.title} 삭제`}
                      title="삭제"
                    >
                      <TrashIcon />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {/* 완료 이력 이어서 보기 — 오래된 완료 항목까지 */}
      {filter === 'done' && doneMore && doneTasks && (
        <div className="mt-4 text-center">
          <button type="button" className="btn-secondary" disabled={doneLoading} onClick={() => loadDone(doneTasks[doneTasks.length - 1])}>
            {doneLoading ? '불러오는 중…' : '더 보기'}
          </button>
        </div>
      )}

      {deleting && (
        <DeleteDialog
          noun="할 일"
          series={!!deleting.series_id}
          message={`${deleting.title}${deleting.due_date ? ` · ${fmt(parseDate(deleting.due_date), 'M월 d일')} 마감` : ''}`}
          onOne={async () => {
            await api.del(`/tasks/${deleting.id}`)
            setDeleting(null)
            load()
          }}
          onAll={async () => {
            await api.del(`/tasks/series/${deleting.series_id}`)
            setDeleting(null)
            load()
          }}
          onCancel={() => setDeleting(null)}
        />
      )}

      {editing && (
        <TaskModal
          task={editing}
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

function QuickAdd({ onAdded }: { onAdded: () => void }) {
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(todayStr())
  const [priority, setPriority] = useState(0)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    try {
      await api.post('/tasks', { title, due_date: due || null, priority, created_at: toDateTimeStr(new Date()) })
      setTitle('')
      onAdded()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className="card flex flex-wrap items-center gap-2 p-2 transition focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15"
    >
      <input
        className="min-h-10 min-w-40 flex-1 bg-transparent px-2 text-[15px] outline-none placeholder:text-ink-subtle"
        placeholder="할 일 추가…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="할 일 제목"
      />
      <DateField label="마감일" value={due} onChange={setDue} clearable emptyLabel="기한 없음" compact />
      <select
        className="min-h-9 rounded-lg border border-line bg-surface-muted px-2 text-xs text-ink-muted transition hover:border-line-strong"
        value={priority}
        onChange={(e) => setPriority(Number(e.target.value))}
        aria-label="우선순위"
      >
        {[0, 1, 2, 3].map((p) => (
          <option key={p} value={p}>
            우선순위: {PRIORITY[p].label}
          </option>
        ))}
      </select>
      <button className="btn-primary" disabled={busy || !title.trim()}>
        추가
      </button>
    </form>
  )
}
