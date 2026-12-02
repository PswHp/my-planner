import { useCallback, useState, type Dispatch, type SetStateAction } from 'react'
import { api, type Task } from './api'
import { toDateTimeStr } from './date'

/**
 * 목록에서 바로 완료 체크 · 해제 — 화면에 먼저 반영하고 저장 (실패하면 onError 후 다시 불러오기)
 * checked: 이 화면에서 체크한 할 일 — 보통은 완료하면 목록에서 빠지는 할 일도
 *          줄 그은 채 그 자리에 남겨 두려고 씀 (바로 사라지면 뭘 눌렀는지 헷갈림). keepChecked 와 함께 사용
 */
export function useTaskToggle({
  setTasks,
  onError,
  reload,
  afterSave,
}: {
  setTasks: Dispatch<SetStateAction<Task[]>>
  onError: (message: string) => void
  reload: () => void
  afterSave?: () => void | Promise<void>
}) {
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())

  const toggle = useCallback(
    async (t: Task) => {
      const done = !t.done
      const completed_at = done ? toDateTimeStr(new Date()) : null
      setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, done: (done ? 1 : 0) as Task['done'], completed_at } : x)))
      setChecked((s) => {
        const next = new Set(s)
        if (done) next.add(t.id)
        else next.delete(t.id)
        return next
      })
      try {
        await api.patch(`/tasks/${t.id}`, { done, completed_at })
        await afterSave?.()
      } catch (e) {
        onError((e as Error).message)
        reload()
      }
    },
    [setTasks, onError, reload, afterSave],
  )

  return { toggle, checked }
}

/** 이 화면에서 체크한 일은 미완료로 쳐서 목록 · 순서를 고른 뒤, 실제(완료) 상태로 되돌려 줌 */
export function keepChecked(tasks: Task[], checked: ReadonlySet<string>, pick: (tasks: Task[]) => Task[]): Task[] {
  if (checked.size === 0) return pick(tasks)
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const asOpen = tasks.map((t) => (checked.has(t.id) ? { ...t, done: 0 as const } : t))
  return pick(asOpen).map((t) => byId.get(t.id)!)
}
