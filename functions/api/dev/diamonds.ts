import type { Handler } from '../../_lib/env'
import { HttpError, json, readJson } from '../../_lib/http'

/** 한 번에 넣을 수 있는 최대 개수 */
const MAX = 100000

/**
 * POST /api/dev/diamonds { amount? } — ⚠️ 로컬 개발 전용: 다이아 넣기 (결제 연동 전 교환 · 뽑기 흐름 확인용)
 * amount: 1 ~ 100000 정수, 없으면 100.
 * npm run dev:local 이 DEV_TOOLS=1 로 서버를 띄울 때만 동작. 배포 환경에는 이 값이 없어서 항상 404.
 */
export const onRequestPost: Handler = async ({ request, env, data }) => {
  if (env.DEV_TOOLS !== '1') throw new HttpError(404, '찾을 수 없습니다.')
  const body = await readJson(request).catch(() => ({}) as Record<string, unknown>)
  const amount = body.amount ?? 100
  if (typeof amount !== 'number' || !Number.isInteger(amount) || amount < 1 || amount > MAX)
    throw new HttpError(400, `다이아는 1 ~ ${MAX.toLocaleString()}개 사이 정수로 입력해 주세요.`)
  const row = await env.DB.prepare('UPDATE users SET diamonds = diamonds + ? WHERE id = ? RETURNING diamonds')
    .bind(amount, data.user.id)
    .first<{ diamonds: number }>()
  return json({ diamonds: row?.diamonds ?? 0 })
}
