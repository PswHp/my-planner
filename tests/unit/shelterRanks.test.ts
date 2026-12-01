/**
 * 지난주 보호소 순위 저장 · 재사용 (functions/_lib/shelter.ts RANK_WEEK_SQL · migrations/0014)
 * 실제 마이그레이션을 메모리 SQLite에 적용해, 서버가 쓰는 SQL 그대로 확인
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, test } from 'node:test'
import { badgeOfRank, INVALIDATE_WEEK_RANKS_SQL, RANK_WEEK_SQL } from '../../functions/_lib/shelter.ts'
import { USER_TABLES } from '../../functions/_lib/userTables.ts'
import { currentWeek, previousWeek, rankTotals } from '../../functions/_lib/week.ts'

const MIGRATIONS = join(import.meta.dirname, '..', '..', 'migrations')
let db: DatabaseSync

const addUser = (id: string) => db.prepare('INSERT INTO users (id, email, name) VALUES (?, ?, ?)').run(id, `${id}@t`, id)
let op = 0
const donate = (user: string, week: string, amount: number) =>
  db.prepare('INSERT INTO donations (user_id, op_id, week, amount) VALUES (?, ?, ?, ?)').run(user, `op${++op}`, week, amount)
const rankWeek = (week: string) => RANK_WEEK_SQL.forEach((s) => db.prepare(s).run(week))
const ranks = (week: string) =>
  db
    .prepare('SELECT user_id, total, rank FROM shelter_week_ranks WHERE week = ? ORDER BY rank, user_id')
    .all(week)
    .map((r) => ({ ...r }))
const ranked = (week: string) => db.prepare('SELECT 1 FROM shelter_ranked_weeks WHERE week = ?').all(week).length === 1
/** DELETE /api/me 와 같은 순서로 사용자 삭제 + 저장 순위 무효화 */
const deleteUser = (id: string) => {
  for (const t of USER_TABLES) db.prepare(`DELETE FROM ${t} WHERE user_id = ?`).run(id)
  db.prepare('DELETE FROM users WHERE id = ?').run(id)
  for (const s of INVALIDATE_WEEK_RANKS_SQL) db.exec(s)
}

beforeEach(() => {
  db = new DatabaseSync(':memory:')
  for (const f of readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort())
    db.exec(readFileSync(join(MIGRATIONS, f), 'utf8'))
  for (const u of ['a', 'b', 'c', 'd']) addUser(u)
})

describe('지난주 보호소 순위 저장', () => {
  test('공동 순위: SQL RANK()가 rankTotals와 같음 (1, 2, 2, 4), 1~3위만 배지', () => {
    const w = '2026-11-23'
    donate('a', w, 500)
    donate('b', w, 200)
    donate('b', w, 100) // 같은 사람 여러 번 → 합계
    donate('c', w, 300)
    donate('d', w, 100)
    rankWeek(w)
    const got = ranks(w)
    const expected = rankTotals([
      { user_id: 'a', total: 500 },
      { user_id: 'b', total: 300 },
      { user_id: 'c', total: 300 },
      { user_id: 'd', total: 100 },
    ])
    assert.deepEqual(
      got.map((r) => [r.user_id, r.total, r.rank]),
      expected
        .map((r) => [r.user_id, r.total, r.rank])
        .sort((x, y) => (x[2] as number) - (y[2] as number) || String(x[0]).localeCompare(String(y[0]))),
    )
    assert.deepEqual(
      got.map((r) => badgeOfRank(r as { rank: number })),
      [1, 2, 2, null],
    )
  })

  test('기부자가 없는 주: 계산한 주로 기록되고 순위는 비어 있음 (배지 없음, 다시 계산하지 않음)', () => {
    rankWeek('2026-11-16')
    assert.equal(ranked('2026-11-16'), true)
    assert.deepEqual(ranks('2026-11-16'), [])
    assert.equal(badgeOfRank(undefined), null)
  })

  test('한 번 계산하면 재사용: 다시 불러도 그대로 (끝난 주에 기록이 더해져도 다시 집계하지 않음)', () => {
    const w = '2026-11-23'
    donate('a', w, 500)
    rankWeek(w)
    donate('b', w, 9999) // 실제로는 끝난 주에 생기지 않음
    rankWeek(w)
    assert.deepEqual(
      ranks(w).map((r) => r.user_id),
      ['a'],
    )
  })

  test('탈퇴하면 비우고 다시 계산 → 지금 코드(매번 집계)와 같은 결과', () => {
    const w = '2026-11-23'
    donate('a', w, 900)
    donate('b', w, 700)
    donate('c', w, 700)
    donate('d', w, 100)
    rankWeek(w)
    assert.deepEqual(
      ranks(w).map((r) => r.rank),
      [1, 2, 2, 4],
    )
    deleteUser('a')
    assert.equal(ranked(w), false)
    rankWeek(w)
    assert.deepEqual(
      ranks(w).map((r) => [r.user_id, r.rank]),
      [
        ['b', 1],
        ['c', 1],
        ['d', 3],
      ],
    )
  })

  test('월요일 경계: 한국 시간 월요일 00:00이 되면 "지난주"가 바뀌어 새 주를 따로 계산', () => {
    // 2026-12-06(일) 23:59 KST = 14:59 UTC, 2026-12-07(월) 00:00 KST = 15:00 UTC
    const sunday = currentWeek(new Date('2026-12-06T14:59:00Z'))
    const monday = currentWeek(new Date('2026-12-07T15:00:00Z'))
    assert.equal(previousWeek(sunday), '2026-11-23')
    assert.equal(previousWeek(monday), '2026-11-30')
    donate('a', '2026-11-23', 300)
    donate('b', '2026-11-30', 500)
    rankWeek(previousWeek(sunday))
    rankWeek(previousWeek(monday))
    assert.deepEqual(
      ranks('2026-11-23').map((r) => r.user_id),
      ['a'],
    )
    assert.deepEqual(
      ranks('2026-11-30').map((r) => r.user_id),
      ['b'],
    )
  })
})
