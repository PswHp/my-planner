import { useEffect, useState } from 'react'
import { preloadFishingArt } from './FishingDraw'
import { ItemArt, itemName, RarityBadge } from '../../components/Items'
import { Modal } from '../../components/Modal'
import { PixelArt } from '../../components/Pixel'
import { COIN, GIFTS } from '../../components/rewardSprites'
import { ACCESSORIES } from '../../lib/accessories'
import { ANIMALS } from '../../lib/animals'
import { api, ApiError, type Balance, type DrawOutcome, type DrawResult, type Me } from '../../lib/api'
import {
  COIN_BOX_ODDS,
  COINS_PER_DIAMOND,
  DAILY_BOX_ODDS,
  diamondsFor,
  DRAW_PRICE,
  DUP_COINS,
  PITY_CHOICES,
  PITY_TARGET,
} from '../../lib/shop'

/* ---------------------------------------------------------------------------
   코인 뽑기
--------------------------------------------------------------------------- */
export function GachaPanel({
  user,
  onResult,
  onShortfall,
}: {
  user: Me
  onResult: (title: string, out: DrawOutcome, newAnimals: string[], fishing?: boolean) => void
  onShortfall: (shortfall: number) => void
}) {
  const [busy, setBusy] = useState<1 | 10 | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lack, setLack] = useState<{ count: 1 | 10; shortfall: number } | null>(null)
  const [picking, setPicking] = useState(false)
  const picks = Math.floor(user.pity / PITY_TARGET)
  const progress = Math.min(user.pity, PITY_TARGET)
  useEffect(preloadFishingArt, [])

  const draw = async (count: 1 | 10) => {
    setError(null)
    // 부족하면 서버에 보내기 전에 바로 안내 (서버도 같은 검사를 함)
    if (user.coins < DRAW_PRICE[count]) return setLack({ count, shortfall: DRAW_PRICE[count] - user.coins })
    setBusy(count)
    try {
      const out = await api.post<DrawOutcome>('/shop/draw', { count })
      const newAnimals = out.results.filter((r) => r.kind === 'animal' && !r.duplicate).map((r) => r.id)
      onResult(count === 1 ? '코인 상자 1회' : '코인 상자 10회', out, newAnimals, true)
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && typeof e.data.shortfall === 'number') setLack({ count, shortfall: e.data.shortfall })
      else setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <section className="card p-5" aria-labelledby="coin-box-title">
        <div className="flex items-center gap-4">
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-card bg-point-orange-soft">
            <PixelArt sprite={GIFTS[1]} scale={4} className="animate-bob-slow" />
          </div>
          <div className="min-w-0">
            <h2 id="coin-box-title" className="text-lg font-bold">
              코인 상자
            </h2>
            <p className="text-sm text-ink-muted">데일루미 또는 액세서리가 하나 나와요. 이미 가진 것이 나오면 코인으로 돌려드려요.</p>
          </div>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <button type="button" className="btn-secondary min-h-14 flex-col gap-0.5" disabled={!!busy} onClick={() => draw(1)}>
            <span className="text-[15px] font-bold">{busy === 1 ? '여는 중…' : '1회 뽑기'}</span>
            <span className="flex items-center gap-1 text-xs text-ink-muted">
              <PixelArt sprite={COIN} scale={2} /> {DRAW_PRICE[1].toLocaleString()}코인
            </span>
          </button>
          <button type="button" className="btn-primary min-h-14 flex-col gap-0.5" disabled={!!busy} onClick={() => draw(10)}>
            <span className="text-[15px] font-bold">{busy === 10 ? '여는 중…' : '10회 뽑기'}</span>
            <span className="flex items-center gap-1 text-xs opacity-90">
              <PixelArt sprite={COIN} scale={2} /> {DRAW_PRICE[10].toLocaleString()}코인 · 데일루미 1마리 이상
            </span>
          </button>
        </div>
        {error && <p className="alert-error mt-3">{error}</p>}

        {/* SSR 동물 선택 */}
        <div className="mt-5 rounded-card bg-surface-muted p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold">
              SSR 데일루미 선택까지{' '}
              <span className="text-brand tabular-nums">
                {progress}/{PITY_TARGET}회
              </span>
            </p>
            {picks > 1 && <span className="text-xs font-semibold text-brand-ink">{picks}번 고를 수 있어요</span>}
          </div>
          <div
            className="progress mt-2"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={PITY_TARGET}
            aria-label="SSR 데일루미 선택까지"
          >
            <span style={{ width: `${(progress / PITY_TARGET) * 100}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink-subtle">
            코인 상자를 {PITY_TARGET}번 열 때마다 달빛 고양이 · 별빛 토끼 중 하나를 골라 받아요. 남은 횟수는 이어져요.
          </p>
          <button type="button" className="btn-primary mt-3 w-full" disabled={picks < 1} onClick={() => setPicking(true)}>
            SSR 데일루미 선택
          </button>
        </div>
      </section>

      <OddsCard />

      {lack && (
        <Modal title="코인이 부족해요" onClose={() => setLack(null)}>
          <div className="space-y-3 text-sm">
            <p>
              {lack.count}회 뽑기에는 <b>{DRAW_PRICE[lack.count].toLocaleString()}코인</b>이 필요해요. 지금{' '}
              <b className="text-danger">{lack.shortfall.toLocaleString()}코인</b>이 부족해요.
            </p>
            <p className="rounded-control bg-surface-muted px-3 py-2.5 text-ink-muted">
              다이아 <b className="text-ink">{diamondsFor(lack.shortfall)}개</b>를 교환하면 채울 수 있어요. (다이아 1개 ={' '}
              {COINS_PER_DIAMOND}코인)
            </p>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" className="btn-ghost" onClick={() => setLack(null)}>
              닫기
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                const short = lack.shortfall
                setLack(null)
                onShortfall(short)
              }}
            >
              코인 교환하러 가기
            </button>
          </div>
        </Modal>
      )}

      {picking && (
        <SsrPickModal
          owned={user.animals}
          onClose={() => setPicking(false)}
          onPicked={(out) => {
            setPicking(false)
            onResult('SSR 데일루미 선택', out, out.results[0].duplicate ? [] : [out.results[0].id])
          }}
        />
      )}
    </div>
  )
}

/** 확률 공개 */
function OddsCard() {
  const perItem = (kind: 'accessory' | 'animal', rarity: string, pct: number) => {
    const n =
      kind === 'animal'
        ? ANIMALS.filter((a) => a.rarity === rarity).length
        : ACCESSORIES.filter((a) => a.rarity === rarity && a.id !== 'sage_vest').length
    return n ? Math.round((pct / n) * 1000) / 1000 : 0
  }
  return (
    <section className="card self-start p-5 text-sm" aria-labelledby="odds-title">
      <h2 id="odds-title" className="font-bold">
        확률 안내
      </h2>
      <details className="mt-2" open>
        <summary className="cursor-pointer text-xs font-semibold text-ink-muted">코인 상자 1회</summary>
        <table className="mt-2 w-full text-xs tabular-nums">
          <thead className="text-ink-subtle">
            <tr>
              <th className="py-1 text-left font-semibold">등급</th>
              <th className="py-1 text-right font-semibold">액세서리</th>
              <th className="py-1 text-right font-semibold">데일루미</th>
            </tr>
          </thead>
          <tbody>
            {(['N', 'R', 'SR', 'SSR'] as const).map((r) => {
              const acc = COIN_BOX_ODDS.find(([k, rr]) => k === 'accessory' && rr === r)![2]
              const ani = COIN_BOX_ODDS.find(([k, rr]) => k === 'animal' && rr === r)![2]
              return (
                <tr key={r} className="border-t border-line">
                  <td className="py-1.5">
                    <RarityBadge rarity={r} small />
                  </td>
                  <td className="py-1.5 text-right">
                    {acc}% <span className="text-ink-subtle">(각 {perItem('accessory', r, acc)}%)</span>
                  </td>
                  <td className="py-1.5 text-right">
                    {ani}% <span className="text-ink-subtle">(각 {perItem('animal', r, ani)}%)</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="mt-2 text-[11px] leading-relaxed text-ink-subtle">
          10회 뽑기에서 10개가 모두 액세서리면 마지막 결과를 데일루미로 바꿔 드려요(N·R·SR·SSR = 21:6:2:1).
        </p>
      </details>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-semibold text-ink-muted">일일 접속 상자 (액세서리)</summary>
        <p className="mt-2 text-xs tabular-nums">{DAILY_BOX_ODDS.map(([r, p]) => `${r} ${p}%`).join(' · ')}</p>
      </details>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-semibold text-ink-muted">중복 보상 코인</summary>
        <table className="mt-2 w-full text-xs tabular-nums">
          <thead className="text-ink-subtle">
            <tr>
              <th className="py-1 text-left font-semibold">등급</th>
              <th className="py-1 text-right font-semibold">일일 상자</th>
              <th className="py-1 text-right font-semibold">코인 상자 액세서리</th>
              <th className="py-1 text-right font-semibold">코인 상자 데일루미</th>
            </tr>
          </thead>
          <tbody>
            {(['N', 'R', 'SR', 'SSR'] as const).map((r) => (
              <tr key={r} className="border-t border-line">
                <td className="py-1.5">{r}</td>
                <td className="py-1.5 text-right">{DUP_COINS.daily[r]}</td>
                <td className="py-1.5 text-right">{DUP_COINS.coinAccessory[r]}</td>
                <td className="py-1.5 text-right">{DUP_COINS.coinAnimal[r]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}

/** SSR 동물 고르기 (누적 60회) */
function SsrPickModal({ owned, onClose, onPicked }: { owned: string[]; onClose: () => void; onPicked: (out: DrawOutcome) => void }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const pick = async (animal: string) => {
    setBusy(animal)
    setError(null)
    try {
      const r = await api.post<{ result: DrawResult; balance: Balance }>('/shop/ssr', { animal })
      onPicked({ results: [r.result], dupCoins: r.result.coins, balance: r.balance })
    } catch (e) {
      setError((e as Error).message)
      setBusy(null)
    }
  }
  return (
    <Modal title="SSR 데일루미 선택" onClose={onClose}>
      <p className="mb-3 text-sm text-ink-muted">
        함께할 SSR 데일루미를 골라 주세요. 누적 횟수는 {PITY_TARGET}회만 빠지고 나머지는 남아요.
      </p>
      <ul className="grid grid-cols-2 gap-3">
        {PITY_CHOICES.map((id) => {
          const have = owned.includes(id)
          return (
            <li key={id}>
              <button
                type="button"
                disabled={!!busy}
                onClick={() => pick(id)}
                className="flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-card border border-line bg-surface p-3 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-raised disabled:cursor-wait"
              >
                <span className="grid h-32 w-full place-items-end justify-center rounded-[12px] bg-surface-muted pb-2">
                  <ItemArt kind="animal" id={id} size={110} className={busy === id ? 'animate-bob' : ''} />
                </span>
                <span className="text-[15px] font-bold">{itemName('animal', id)}</span>
                <RarityBadge rarity="SSR" />
                {have && <span className="text-[11px] text-ink-subtle">이미 있어요 · 고르면 {DUP_COINS.coinAnimal.SSR}코인</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {error && <p className="alert-error mt-3">{error}</p>}
    </Modal>
  )
}
