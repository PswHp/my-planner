import { useState, type FormEvent } from 'react'
import { api, type Task } from '../lib/api'
import { todayStr } from '../lib/date'
import { PRIORITY } from '../lib/tasks'
import { DateField } from './DateTimePicker'
import { EventCalendarPanel } from './EventCalendarPanel'
import { RepeatIcon } from './Icons'
import { Field, Modal } from './Modal'
import { DeleteDialog, SeriesEditDialog } from './SeriesDialogs'

/** 할 일 수정 모달 — 반복 할 일이면 저장/삭제 때 범위를 묻습니다 */
export function TaskModal({ task, onClose, onSaved }: { task: Task; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(task.title)
  const [notes, setNotes] = useState(task.notes)
  const [due, setDue] = useState(task.due_date ?? '')
  const [priority, setPriority] = useState<number>(task.priority)
  const [error, setError] = useState<string | null>(null)

  const [askSaveScope, setAskSaveScope] = useState(false)
  const single = () => api.patch(`/tasks/${task.id}`, { title, notes, due_date: due || null, priority })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (task.series_id) return setAskSaveScope(true) // 이 할 일만 / 반복 전체
    try {
      await single()
      onSaved()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const remove = async () => {
    await api.del(`/tasks/${task.id}`)
    onSaved()
  }

  return (
    <>
      {askSaveScope && (
        <SeriesEditDialog
          noun="할 일"
          keeps="마감일과 완료 여부는"
          changes="제목 · 메모 · 우선순위"
          onOne={async () => {
            await single()
            onSaved()
          }}
          onAll={async () => {
            await api.patch(`/tasks/series/${task.series_id}`, { title, notes, priority })
            onSaved()
          }}
          onCancel={() => setAskSaveScope(false)}
        />
      )}
      {confirmingDelete && (
        <DeleteDialog
          noun="할 일"
          series={!!task.series_id}
          message={title.trim() || task.title}
          onOne={remove}
          onAll={async () => {
            await api.del(`/tasks/series/${task.series_id}`)
            onSaved()
          }}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
      <Modal
        title="할 일 수정"
        onClose={onClose}
        aside={
          <EventCalendarPanel kind="task" focus={due || todayStr()} rangeStart={due} rangeEnd={due} excludeId={task.id} onPick={setDue} />
        }
        footer={
          <>
            <button type="button" className="btn-danger" onClick={() => setConfirmingDelete(true)}>
              삭제
            </button>
            <button type="button" className="btn-ghost ml-auto" onClick={onClose}>
              취소
            </button>
            <button type="submit" form="task-form" className="btn-primary" disabled={!title.trim()}>
              저장
            </button>
          </>
        }
      >
        <form id="task-form" onSubmit={save} className="space-y-4">
          <Field label="제목">
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          </Field>
          {task.series_id && (
            <p className="flex items-center gap-1.5 rounded-control bg-brand-soft px-3 py-2 text-xs font-medium text-brand-ink">
              <RepeatIcon size={16} /> 반복 할 일에 속한 할 일이에요
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
            <Field label="마감일">
              <DateField label="마감일" value={due} onChange={setDue} clearable emptyLabel="기한 없음" />
            </Field>
            <Field label="우선순위">
              <select className="input" value={priority} onChange={(e) => setPriority(Number(e.target.value))}>
                {[0, 1, 2, 3].map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY[p].label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="메모">
            <textarea className="input min-h-24" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          {error && <p className="alert-error">{error}</p>}
        </form>
      </Modal>
    </>
  )
}
