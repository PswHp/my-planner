import type { Handler } from '../_lib/env'
import { json, requireDate } from '../_lib/http'
import { rewardDate } from '../_lib/rewards'

/**
 * GET /api/notices[?date=YYYY-MM-DD] — 상단 바 알림 (앱을 열 때 계산, 따로 저장하지 않음)
 *  - events: 오늘 일정 요약 (개수 + 오늘 시작하는 첫 시간 일정)
 *  - tasks:  오늘 마감인 미완료 할 일 개수
 *  - reward: 오늘 접속 보상을 아직 안 받았으면
 *  - message: 운영자가 보낸 알림 (user_messages, 보낸 지 14일까지 · 맨 앞에)
 * 해당하는 것만 돌려줍니다. id에 날짜가 들어 있어 '읽음' 표시는 하루 단위로 초기화됩니다.
 * date를 생략하면 보상 기준 시간대(서울)의 오늘. (테스트에서 날짜를 고정할 때 사용)
 */
export const onRequestGet: Handler = async ({ env, request, data }) => {
  const param = new URL(request.url).searchParams.get('date')
  const date = param === null ? rewardDate() : requireDate(param, 'date')
  const uid = data.user.id

  const [messages, events, first, tasks, reward] = await env.DB.batch([
    // 운영자 알림: 보낸 지 14일까지 (migrations/0018)
    env.DB.prepare(
      `SELECT id, body, created_at FROM user_messages
        WHERE user_id = ? AND created_at >= datetime('now', '-14 days')
        ORDER BY created_at DESC, id DESC`,
    ).bind(uid),
    // +start_at: 겹침 조건은 그대로, (user_id, end_at) 인덱스로 찾게 함 (migrations/0016)
    env.DB.prepare('SELECT COUNT(*) AS n FROM events WHERE user_id = ? AND +start_at <= ? AND end_at >= ?').bind(
      uid,
      `${date}T23:59`,
      `${date}T00:00`,
    ),
    env.DB.prepare(
      `SELECT title, substr(start_at, 12, 5) AS time FROM events
        WHERE user_id = ? AND all_day = 0 AND start_at >= ? AND start_at <= ?
        ORDER BY start_at LIMIT 1`,
    ).bind(uid, `${date}T00:00`, `${date}T23:59`),
    env.DB.prepare('SELECT COUNT(*) AS n FROM tasks WHERE user_id = ? AND done = 0 AND due_date = ?').bind(uid, date),
    env.DB.prepare('SELECT 1 FROM daily_logins WHERE user_id = ? AND login_date = ?').bind(uid, date),
  ])

  const count = (r: D1Result) => (r.results[0] as { n: number }).n
  const notices: unknown[] = []
  for (const m of messages.results as { id: number; body: string; created_at: string }[]) {
    notices.push({ id: `message:${m.id}`, kind: 'message', body: m.body, created_at: m.created_at })
  }
  const eventCount = count(events)
  if (eventCount > 0) {
    const firstEvent = first.results[0] as { title: string; time: string } | undefined
    notices.push({ id: `events:${date}`, kind: 'events', count: eventCount, first: firstEvent ?? null })
  }
  const taskCount = count(tasks)
  if (taskCount > 0) notices.push({ id: `tasks:${date}`, kind: 'tasks', count: taskCount })
  if (reward.results.length === 0) notices.push({ id: `reward:${date}`, kind: 'reward' })

  return json({ date, notices })
}
