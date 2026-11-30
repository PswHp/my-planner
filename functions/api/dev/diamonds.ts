import type { Handler } from '../../_lib/env'
import { HttpError, json } from '../../_lib/http'

/**
 * POST /api/dev/diamonds — ⚠️ 로컬 개발 전용: 다이아 100개 넣기 (결제 연동 전 교환 · 뽑기 흐름 확인용)
 * npm run dev:local 이 DEV_TOOLS=1 로 서버를 띄울 때만 동작. 배포 환경에는 이 값이 없어서 항상 404.
 */
export const onRequestPost: Handler = async ({ env, data }) => {
  if (env.DEV_TOOLS !== '1') throw new HttpError(404, '찾을 수 없습니다.')
  const row = await env.DB.prepare('UPDATE users SET diamonds = diamonds + 100 WHERE id = ? RETURNING diamonds')
    .bind(data.user.id)
    .first<{ diamonds: number }>()
  return json({ diamonds: row?.diamonds ?? 0 })
}
