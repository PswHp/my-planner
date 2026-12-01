import { insertRow, pick } from '../../_lib/crud'
import type { Handler } from '../../_lib/env'
import { HttpError, json, readJson, requireDate } from '../../_lib/http'
import { taskResource } from '../../_lib/resources'

const ORDER = 'ORDER BY done, due_date IS NULL, due_date, priority DESC, created_at DESC'
const HISTORY_PAGE = 50

/**
 * GET /api/tasks — 할 일 목록. 화면마다 필요한 것만 받도록 조건을 줄 수 있음 (여러 조건은 합집합)
 *   open=1      미완료 전부 (기한 지남 · 다가오는 · 기한 없음)
 *   from, to    그 기간(YYYY-MM-DD)이 마감인 할 일 — 완료 포함
 *   undated=1   기한 없는 할 일 — 완료 포함
 *   조건 없음    전체 (예전과 같음)
 * 완료 이력:  done=1[&limit=50][&before=<completed_at>&beforeId=<id>] — 최근 완료 순, 이어서 보기는 마지막 항목 기준
 * 미완료와 완료를 나눠 묶어(UNION ALL) 각 부분이 (user_id, done, due_date) 인덱스를 쓰게 함
 */
export const onRequestGet: Handler = async ({ env, request, data }) => {
  const q = new URL(request.url).searchParams
  const uid = data.user.id
  if (q.get('done') === '1') return json(await completedHistory(env.DB, uid, q))

  const open = q.get('open') === '1'
  const undated = q.get('undated') === '1'
  const ranged = q.has('from') || q.has('to')
  if (!open && !undated && !ranged) {
    const { results } = await env.DB.prepare(`SELECT * FROM tasks WHERE user_id = ? ${ORDER}`).bind(uid).all()
    return json(results)
  }

  const parts: string[] = []
  const binds: unknown[] = []
  if (open) {
    parts.push('SELECT * FROM tasks WHERE user_id = ? AND done = 0')
    binds.push(uid)
  }
  if (ranged) {
    const from = requireDate(q.get('from'), 'from')
    const to = requireDate(q.get('to'), 'to')
    // 미완료는 open 에서 이미 가져왔으면 완료만
    parts.push(`SELECT * FROM tasks WHERE user_id = ? AND ${open ? 'done = 1 AND ' : ''}due_date BETWEEN ? AND ?`)
    binds.push(uid, from, to)
  }
  if (undated) {
    parts.push(`SELECT * FROM tasks WHERE user_id = ? AND ${open ? 'done = 1 AND ' : ''}due_date IS NULL`)
    binds.push(uid)
  }
  // 기간과 기한 없음은 겹치지 않고, open 과는 done 으로 나뉘므로 UNION ALL 로 중복 없음
  const { results } = await env.DB.prepare(`SELECT * FROM (${parts.join(' UNION ALL ')}) ${ORDER}`)
    .bind(...binds)
    .all()
  return json(results)
}

/** 완료 이력 한 쪽 — completed_at 최근 순 (같으면 id 역순), completed_at 이 없는 옛 기록은 맨 뒤 */
async function completedHistory(db: D1Database, uid: string, q: URLSearchParams) {
  const limit = Number(q.get('limit') ?? HISTORY_PAGE)
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new HttpError(400, 'limit 은 1 ~ 200 사이 정수여야 합니다.')
  const before = q.get('before')
  const beforeId = q.get('beforeId')
  if ((before === null) !== (beforeId === null) || (before?.length ?? 0) > 32 || (beforeId?.length ?? 0) > 64)
    throw new HttpError(400, 'before 와 beforeId 는 함께 보내야 합니다.')
  let where = ''
  const binds: unknown[] = [uid]
  if (before === '') {
    where = 'AND completed_at IS NULL AND id < ?'
    binds.push(beforeId)
  } else if (before !== null) {
    where = 'AND (completed_at < ? OR (completed_at = ? AND id < ?) OR completed_at IS NULL)'
    binds.push(before, before, beforeId)
  }
  const { results } = await db
    .prepare(`SELECT * FROM tasks WHERE user_id = ? AND done = 1 ${where} ORDER BY completed_at DESC, id DESC LIMIT ?`)
    .bind(...binds, limit)
    .all()
  return results
}

export const onRequestPost: Handler = async ({ env, request, data }) => {
  const values = pick(taskResource, await readJson(request), false)
  if (values.done === 1 && !values.completed_at) values.completed_at = values.created_at
  return json(await insertRow(env.DB, taskResource, data.user.id, values), 201)
}
