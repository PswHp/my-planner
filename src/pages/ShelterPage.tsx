import { useCallback, useEffect, useState } from 'react'
import { ItemArt, itemName } from '../components/Items'
import { PageHeader } from '../components/PageHeader'
import { BadgeMedal } from '../components/UserBadge'
import { PixelArt } from '../components/Pixel'
import { COIN } from '../components/rewardSprites'
import { api, type Balance, type Me } from '../lib/api'
import { fmt } from '../lib/date'

/**
 * 보호소 — 게임 속 기부 (실제 기부가 아니에요)
 * 100코인 단위 · 기부 가능 코인(일일 접속 보상 · 일일 상자 중복 보상)으로만 · 주간 순위(월요일 00:00 초기화) · 첫 주 공동 목표
 */
interface ShelterView {
  week: string
  resetAt: string
  unit: number
  donatable: number
  coins: number
  weekTotal: number
  ranking: Row[]
  myRank: Row | null
  goal: { target: number; total: number; reached: boolean; reward: string } | null
  badges: Row[]
  myBadge: 1 | 2 | 3 | null
}
interface Row {
  rank: number
  name: string
  total: number
  me: boolean
}

export default function ShelterPage({ user, onUserPatch }: { user: Me; onUserPatch: (patch: Partial<Me>) => void }) {
  const [view, setView] = useState<ShelterView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [amount, setAmount] = useState(100)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const load = useCallback(() => {
    api
      .get<ShelterView>('/shelter')
      .then((v) => {
        setView(v)
        setError(null)
      })
      .catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  if (!view)
    return error ? <p className="alert-error">{error}</p> : <p className="py-10 text-center text-sm text-ink-subtle">불러오는 중…</p>

  const max = Math.floor(view.donatable / view.unit) * view.unit
  const step = (d: number) => setAmount((a) => Math.min(Math.max(view.unit, a + d), Math.max(view.unit, max)))

  const donate = async () => {
    if (busy || amount > max) return
    setBusy(true)
    setError(null)
    setDone(null)
    try {
      const r = await api.post<{ amount: number; balance: Balance }>('/shelter/donate', { amount })
      onUserPatch({ coins: r.balance.coins, donatable: r.balance.donatable })
      setDone(`${r.amount.toLocaleString()}코인을 기부했어요. 고마워요!`)
      setAmount(view.unit)
      load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const resetText = fmt(new Date(view.resetAt), 'M월 d일 (EEE) HH:mm')

  return (
    <div>
      <PageHeader title="보호소" description="모은 코인을 보호소 친구들에게 나눠요. (게임 속 기부예요)" />

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          {/* 공동 목표 */}
          {view.goal && (
            <section className="card flex items-center gap-4 p-5" aria-labelledby="goal-title">
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-card bg-brand-soft">
                <ItemArt kind="accessory" id={view.goal.reward} size={72} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 id="goal-title" className="font-bold">
                  이번 주 공동 목표 {view.goal.reached && <span className="ml-1 text-sm text-brand">달성! 🎉</span>}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  모두 함께 {view.goal.target.toLocaleString()}코인을 모으면, 이번 주에 한 번이라도 기부한 친구 모두에게{' '}
                  <b className="text-ink">{itemName('accessory', view.goal.reward)}</b>를 드려요.
                </p>
                <div
                  className="progress mt-2"
                  role="progressbar"
                  aria-valuenow={view.goal.total}
                  aria-valuemin={0}
                  aria-valuemax={view.goal.target}
                  aria-label="공동 목표"
                >
                  <span style={{ width: `${Math.min(100, (view.goal.total / view.goal.target) * 100)}%` }} />
                </div>
                <p className="mt-1 text-xs tabular-nums text-ink-subtle">
                  {view.goal.total.toLocaleString()} / {view.goal.target.toLocaleString()}코인
                </p>
              </div>
            </section>
          )}

          {/* 기부하기 */}
          <section className="card p-5" aria-labelledby="donate-title">
            <h2 id="donate-title" className="font-bold">
              기부하기
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm">
              기부할 수 있는 코인 <PixelArt sprite={COIN} scale={2} />
              <b className="tabular-nums">{view.donatable.toLocaleString()}</b>
              <span className="text-xs text-ink-subtle">(보유 {view.coins.toLocaleString()})</span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
              매일 첫 접속 보상과 일일 상자 중복 보상으로 받은 코인만 기부할 수 있어요. 다이아로 교환하거나 코인 상자에서 받은 코인은 기부에
              쓰이지 않아요.
            </p>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                className="btn-secondary btn-icon min-h-11 min-w-11"
                onClick={() => step(-view.unit)}
                disabled={amount <= view.unit}
                aria-label="100코인 줄이기"
              >
                −
              </button>
              <output
                className="min-w-24 flex-1 rounded-control bg-surface-muted px-3 py-2.5 text-center text-lg font-extrabold tabular-nums"
                aria-live="polite"
              >
                {amount.toLocaleString()}코인
              </output>
              <button
                type="button"
                className="btn-secondary btn-icon min-h-11 min-w-11"
                onClick={() => step(view.unit)}
                disabled={amount >= max}
                aria-label="100코인 늘리기"
              >
                +
              </button>
              <button
                type="button"
                className="btn-ghost shrink-0 text-xs"
                onClick={() => setAmount(Math.max(view.unit, max))}
                disabled={max < view.unit}
              >
                전부
              </button>
            </div>
            {error && <p className="alert-error mt-3">{error}</p>}
            {done && (
              <p className="mt-3 rounded-control bg-brand-soft px-3 py-2.5 text-sm font-medium text-brand-ink" role="status">
                {done}
              </p>
            )}
            <button type="button" className="btn-primary mt-3 w-full" onClick={donate} disabled={busy || max < view.unit || amount > max}>
              {max < view.unit ? `${view.unit}코인부터 기부할 수 있어요` : busy ? '기부 중…' : `${amount.toLocaleString()}코인 기부하기`}
            </button>
          </section>
        </div>

        {/* 주간 순위 */}
        <section className="card self-start p-5" aria-labelledby="rank-title">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="rank-title" className="font-bold">
              이번 주 기부 순위
            </h2>
            <span className="text-[11px] text-ink-subtle">다음 집계 {resetText}</span>
          </div>
          <p className="mt-0.5 text-xs text-ink-subtle">
            이번 주 합계 {view.weekTotal.toLocaleString()}코인 · 1~3위는 다음 주 동안 프로필 배지
          </p>

          {view.ranking.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-subtle">아직 이번 주 기부가 없어요. 첫 기부를 해 보세요!</p>
          ) : (
            <ol className="mt-3 space-y-1">
              {view.ranking.map((r, i) => (
                <RankRow key={i} row={r} />
              ))}
            </ol>
          )}
          {view.myRank && !view.ranking.some((r) => r.me) && (
            <ol className="mt-1 border-t border-dashed border-line pt-1">
              <RankRow row={view.myRank} />
            </ol>
          )}

          <div className="mt-4 border-t border-line pt-3">
            <p className="text-xs font-semibold text-ink-muted">
              지난주 배지{' '}
              {user.badge && (
                <span className="ml-1 text-brand-ink">
                  · 나도 받았어요 <BadgeMedal rank={user.badge} />
                </span>
              )}
            </p>
            {view.badges.length === 0 ? (
              <p className="mt-1 text-xs text-ink-subtle">지난주에는 기부가 없었어요.</p>
            ) : (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {view.badges.map((b, i) => (
                  <li
                    key={i}
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${b.me ? 'bg-brand-soft font-semibold text-brand-ink' : 'bg-surface-muted'}`}
                  >
                    <BadgeMedal rank={b.rank as 1 | 2 | 3} /> {b.me ? '나' : b.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function RankRow({ row }: { row: Row }) {
  return (
    <li
      className={`flex items-center gap-3 rounded-control px-3 py-2 text-sm ${row.me ? 'bg-brand-soft font-semibold text-brand-ink' : ''}`}
    >
      <span className="w-8 shrink-0 text-center font-bold tabular-nums">
        {row.rank <= 3 ? <BadgeMedal rank={row.rank as 1 | 2 | 3} /> : row.rank}
      </span>
      <span className="min-w-0 flex-1 truncate">
        {row.me ? '나' : row.name}
        {row.rank <= 3 && <span className="ml-1 text-xs text-ink-subtle tabular-nums">{row.rank}위</span>}
      </span>
      <span className="shrink-0 tabular-nums">{row.total.toLocaleString()}</span>
    </li>
  )
}
