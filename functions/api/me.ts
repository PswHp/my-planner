import { cookieName, isSecure } from '../_lib/auth'
import type { Handler } from '../_lib/env'
import { HttpError, json, readJson, setCookie } from '../_lib/http'
import { logDeletedUser, purgeDeletedUsers } from '../_lib/deletedUsers'
import { rewardDate } from '../_lib/rewards'
import { animalsQuery, DEFAULT_ANIMAL, ownedAnimalIds } from '../_lib/animals'
import { outfitsQuery, toOutfits } from '../_lib/equips'
import { badgeOfRank, invalidateWeekRanks, isWeekRankedQuery, myWeekRankQuery, rankWeek } from '../_lib/shelter'
import { currentWeek, previousWeek } from '../_lib/week'
import { USER_TABLES } from '../_lib/userTables'

/**
 * GET /api/me — 로그인 사용자 + 지갑(코인 · 기부 가능 코인 · 다이아) + 일일 상자 · SSR 선택 누적
 *  + 대표 동물 · 가진 동물 · 동물별 착용 액세서리 + 보호소 배지 + 오늘 접속 보상 수령 여부 + 첫 가입 환영 코인 대기 여부
 * (페이지를 열 때 한 번만 호출되므로 보상 확인용 API를 따로 부르지 않음)
 * 앱을 열 때마다 보관 기간이 지난 탈퇴 기록도 함께 정리합니다.
 */
export const onRequestGet: Handler = async ({ env, data }) => {
  const db = env.DB
  const uid = data.user.id
  const date = rewardDate()
  const lastWeek = previousWeek(currentWeek())
  const [, result, equips, animals, ranked, myRank] = await db.batch([
    purgeDeletedUsers(db),
    db
      .prepare(
        `SELECT u.coins, u.coins_donatable AS donatable, u.diamonds, u.daily_boxes AS dailyBoxes, u.pity, u.animal,
                u.welcome_claimed AS welcomeClaimed,
                EXISTS(SELECT 1 FROM daily_logins WHERE user_id = u.id AND login_date = ?2) AS claimed
           FROM users u WHERE u.id = ?1`,
      )
      .bind(uid, date),
    outfitsQuery(db, uid),
    animalsQuery(db, uid),
    isWeekRankedQuery(db, lastWeek),
    myWeekRankQuery(db, lastWeek, uid),
  ])
  // 지난주 순위를 아직 계산하지 않았으면(그 주 들어 처음 · 탈퇴로 비워진 뒤) 한 번 계산하고 내 순위만 다시 읽음
  let rankRow = myRank.results[0] as { rank: number } | undefined
  if (ranked.results.length === 0) {
    await db.batch(rankWeek(db, lastWeek))
    rankRow = (await myWeekRankQuery(db, lastWeek, uid).first<{ rank: number }>()) ?? undefined
  }
  const row = (
    result.results as {
      coins: number
      donatable: number
      diamonds: number
      dailyBoxes: number
      pity: number
      animal: string
      welcomeClaimed: number
      claimed: number
    }[]
  )[0]
  const owned = ownedAnimalIds(animals.results as { animal_id: string }[])
  return json({
    ...data.user,
    coins: row?.coins ?? 0,
    donatable: row?.donatable ?? 0,
    diamonds: row?.diamonds ?? 0,
    dailyBoxes: row?.dailyBoxes ?? 0,
    pity: row?.pity ?? 0,
    animal: row && owned.includes(row.animal) ? row.animal : DEFAULT_ANIMAL,
    animals: owned,
    outfits: toOutfits(equips.results as { animal: string; accessory_id: string }[]),
    badge: badgeOfRank(rankRow),
    dailyReward: { date, claimed: row?.claimed === 1 },
    /** 첫 가입 환영 코인을 아직 받지 않았으면 true (POST /api/rewards/welcome) */
    welcomePending: row?.welcomeClaimed === 0,
  })
}

/** PATCH /api/me { animal } — 대표 동물 바꾸기 (가진 동물만) */
export const onRequestPatch: Handler = async ({ env, request, data }) => {
  const body = await readJson(request)
  const { results } = await animalsQuery(env.DB, data.user.id).all<{ animal_id: string }>()
  if (typeof body.animal !== 'string' || !ownedAnimalIds(results).includes(body.animal)) {
    throw new HttpError(400, 'animal: 고를 수 없는 데일루미입니다.')
  }
  await env.DB.prepare('UPDATE users SET animal = ? WHERE id = ?').bind(body.animal, data.user.id).run()
  return json({ animal: body.animal })
}

/** DELETE /api/me — 회원 탈퇴: 사용자의 모든 데이터와 세션을 즉시 삭제 (+ 탈퇴 기록: 해시된 ID와 시각만) */
export const onRequestDelete: Handler = async ({ env, request, data }) => {
  const body = await readJson(request)
  if (body.confirm !== data.user.email) throw new HttpError(400, '확인용 이메일이 일치하지 않습니다.')
  const uid = data.user.id
  await env.DB.batch([
    ...USER_TABLES.map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(uid)),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(uid),
    await logDeletedUser(env.DB, uid),
    purgeDeletedUsers(env.DB),
    ...invalidateWeekRanks(env.DB), // 기부 기록이 지워졌으니 저장된 지난 순위는 다시 계산
  ])
  const secure = isSecure(env, request)
  return json({ ok: true }, 200, { 'set-cookie': setCookie(cookieName('sid', secure), '', { maxAge: 0, secure }) })
}
