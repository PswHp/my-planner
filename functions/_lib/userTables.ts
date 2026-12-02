/**
 * 사용자 데이터가 있는 표 (user_id 열) — 탈퇴(DELETE /api/me)와 DB 복구 후 다시 지우기(scripts/restore-guard.ts)가 함께 씀
 * 표를 새로 만들면 여기에 추가하세요. users 행은 따로 마지막에 지웁니다.
 */
export const USER_TABLES = [
  'user_messages',
  'donations',
  'coin_ledger',
  'draws',
  'ops',
  'daily_logins',
  'user_animals',
  'daily_rewards',
  'user_equips',
  'user_accessories',
  'time_blocks',
  'tasks',
  'events',
  'sessions',
]
