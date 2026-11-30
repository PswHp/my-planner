import { animalsQuery, ownedAnimalIds } from './animals'
import type { Resolved } from './gacha'
import { json } from './http'

/* ==========================================================================
   잔액을 바꾸는 요청의 공통 처리
   - op: 조건(잔액 등)을 만족할 때만 ops 행이 생기고, 같은 batch의 나머지 문장은 그 행이 있을 때만 실행
     (D1 batch는 한 트랜잭션이라 연속 클릭 · 동시 요청에도 잔액이 음수가 되지 않음)
   - 코인: users.coins (전체) · users.coins_donatable (그중 기부 가능 몫) + coin_ledger (출처 기록)
========================================================================== */
export type Db = D1Database

/** 조건을 만족할 때만 op 행 만들기. cond는 users 행(u)에 대한 SQL 조건 */
export const createOp = (db: Db, opId: string, uid: string, kind: string, cond = '1', binds: unknown[] = []) =>
  db
    .prepare(
      `INSERT INTO ops (id, user_id, kind) SELECT ?1, ?2, ?3 FROM users u WHERE u.id = ?2 AND (${cond.replace(/\?(\d+)/g, (_, n) => `?${Number(n) + 3}`)})`,
    )
    .bind(opId, uid, kind, ...binds)

/** op가 만들어졌을 때만 실행할 조건 (WHERE 절에 붙임) */
export const OP_EXISTS = (n: number) => `EXISTS (SELECT 1 FROM ops WHERE id = ?${n})`

/** 코인 변경 + 출처 기록 (op가 있을 때만). donatable: 기부 가능 몫에도 더할지 */
export function addCoins(db: Db, opId: string, uid: string, source: string, amount: number, donatable: boolean) {
  if (amount === 0) return []
  return [
    db
      .prepare(`UPDATE users SET coins = coins + ?3, coins_donatable = coins_donatable + ?4 WHERE id = ?2 AND ${OP_EXISTS(1)}`)
      .bind(opId, uid, amount, donatable ? amount : 0),
    ledger(db, opId, uid, source, amount, donatable ? amount : 0),
  ]
}

/**
 * 코인 사용 — 기부에 쓸 수 없는 코인부터 쓰고, 모자라면 기부 가능 코인을 씀
 * (기부 가능 몫 = min(기존 기부 가능 몫, 남은 코인))
 */
export function spendCoins(db: Db, opId: string, uid: string, source: string, cost: number) {
  return [
    // 기부 가능 몫이 얼마나 줄었는지 먼저 기록 (UPDATE 전 값 기준)
    db
      .prepare(
        `INSERT INTO coin_ledger (user_id, op_id, source, amount, donatable)
         SELECT ?2, ?1, ?3, -?4, MIN(coins_donatable, coins - ?4) - coins_donatable FROM users WHERE id = ?2 AND ${OP_EXISTS(1)}`,
      )
      .bind(opId, uid, source, cost),
    db
      .prepare(`UPDATE users SET coins = coins - ?3, coins_donatable = MIN(coins_donatable, coins - ?3) WHERE id = ?2 AND ${OP_EXISTS(1)}`)
      .bind(opId, uid, cost),
  ]
}

export const ledger = (db: Db, opId: string, uid: string, source: string, amount: number, donatable: number) =>
  db
    .prepare(`INSERT INTO coin_ledger (user_id, op_id, source, amount, donatable) SELECT ?2, ?1, ?3, ?4, ?5 WHERE ${OP_EXISTS(1)}`)
    .bind(opId, uid, source, amount, donatable)

/** 지금 가진 액세서리 · 동물 */
export async function loadOwned(db: Db, uid: string) {
  const [acc, ani] = await db.batch([
    db.prepare('SELECT accessory_id FROM user_accessories WHERE user_id = ?').bind(uid),
    animalsQuery(db, uid),
  ])
  return {
    accessories: (acc.results as { accessory_id: string }[]).map((r) => r.accessory_id),
    animals: ownedAnimalIds(ani.results as { animal_id: string }[]),
  }
}

/** 뽑기 결과 저장 — 새 아이템 지급 + 결과 기록 (op가 있을 때만). 중복 코인은 addCoins로 따로 */
export function grantStatements(db: Db, opId: string, uid: string, source: string, results: Resolved[]) {
  const stmts: D1PreparedStatement[] = []
  results.forEach((r, seq) => {
    if (!r.duplicate) {
      const table = r.kind === 'animal' ? 'user_animals (user_id, animal_id)' : 'user_accessories (user_id, accessory_id)'
      stmts.push(db.prepare(`INSERT OR IGNORE INTO ${table} SELECT ?2, ?3 WHERE ${OP_EXISTS(1)}`).bind(opId, uid, r.id))
    }
    stmts.push(
      db
        .prepare(
          `INSERT INTO draws (op_id, seq, user_id, source, kind, item_id, rarity, duplicate, coins)
           SELECT ?1, ?3, ?2, ?4, ?5, ?6, ?7, ?8, ?9 WHERE ${OP_EXISTS(1)}`,
        )
        .bind(opId, uid, seq, source, r.kind, r.id, r.rarity, r.duplicate ? 1 : 0, r.coins),
    )
  })
  return stmts
}

/** 처리 후 잔액 + op가 만들어졌는지 */
export const balanceQuery = (db: Db, opId: string, uid: string) =>
  db
    .prepare(
      `SELECT coins, coins_donatable AS donatable, diamonds, daily_boxes AS dailyBoxes, pity, ${OP_EXISTS(1)} AS ok FROM users WHERE id = ?2`,
    )
    .bind(opId, uid)

export interface Balance {
  coins: number
  donatable: number
  diamonds: number
  dailyBoxes: number
  pity: number
  ok: number
}

/** 잔액 부족 등으로 처리하지 못했을 때 (409) — 추가 정보 포함 */
export const conflict = (message: string, extra: Record<string, unknown> = {}) => json({ error: message, ...extra }, 409)
