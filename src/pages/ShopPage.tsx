import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { isPlaceholder, ItemArt, itemName, RarityBadge, type ItemKind } from '../components/Items'
import { PageHeader } from '../components/Layout'
import { Modal } from '../components/Modal'
import { PixelArt } from '../components/Pixel'
import { COIN, GIFTS } from '../components/rewardSprites'
import { ACCESSORIES } from '../lib/accessories'
import { ANIMALS } from '../lib/animals'
import { api, ApiError, type Balance, type BoxOpen, type DrawOutcome, type DrawResult, type Me } from '../lib/api'
import {
  COIN_BOX_ODDS,
  COINS_PER_DIAMOND,
  DAILY_BOX_ODDS,
  DIAMOND_PRODUCTS,
  diamondsFor,
  DRAW_PRICE,
  DUP_COINS,
  PITY_CHOICES,
  PITY_TARGET,
} from '../lib/shop'

/* ==========================================================================
   상점 — 코인 교환 · 코인 뽑기 · 다이아 충전
   탭은 주소(?tab=)로 기억 → 코인이 부족하면 교환 탭으로 (필요한 다이아를 미리 넣고 ?back=gacha) → 교환 후 뽑기로 돌아옴
   계산(확률 · 잔액 · 보유 판정)은 모두 서버가 하고, 여기서는 결과만 보여줍니다.
========================================================================== */
type Tab = 'exchange' | 'gacha' | 'charge'
const TABS: [Tab, string][] = [
  ['exchange', '코인 교환'],
  ['gacha', '코인 뽑기'],
  ['charge', '다이아 충전'],
]

type Patch = (patch: Partial<Me>) => void
const balancePatch = (b: Balance): Partial<Me> => ({
  coins: b.coins,
  donatable: b.donatable,
  diamonds: b.diamonds,
  dailyBoxes: b.dailyBoxes,
  pity: b.pity,
})

function DiamondIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3h12l4 6-10 12L2 9z" fill="#7cc6f2" stroke="#3a7fb0" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M2 9h20M9 3 7.5 9 12 21l4.5-12L15 3" fill="none" stroke="#3a7fb0" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

export default function ShopPage({ user, onUserPatch }: { user: Me; onUserPatch: Patch }) {
  const [params, setParams] = useSearchParams()
  const tab = (TABS.some(([t]) => t === params.get('tab')) ? params.get('tab') : 'gacha') as Tab
  const go = (t: Tab, extra: Record<string, string> = {}) => setParams({ tab: t, ...extra }, { replace: true })
  const [shown, setShown] = useState<{ title: string; items: DrawResult[]; dupCoins: number } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const applyBalance = (b: Balance, newAnimals: string[] = []) =>
    onUserPatch({ ...balancePatch(b), animals: [...new Set([...user.animals, ...newAnimals])] })

  return (
    <div>
      <PageHeader title="상점" description="코인으로 상자를 열고, 동물 친구와 액세서리를 모아요." />

      {/* 지갑 */}
      <section className="card mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 p-4" aria-label="보유 재화">
        <div className="flex items-center gap-2.5">
          <PixelArt sprite={COIN} scale={3} />
          <div>
            <p className="text-xs font-semibold text-ink-subtle">코인</p>
            <p className="text-lg font-extrabold tabular-nums">{user.coins.toLocaleString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <DiamondIcon size={24} />
          <div>
            <p className="text-xs font-semibold text-ink-subtle">다이아</p>
            <p className="text-lg font-extrabold tabular-nums">{user.diamonds.toLocaleString()}</p>
          </div>
        </div>
        <p className="text-xs text-ink-subtle sm:ml-auto">
          그중 보호소 기부 가능 코인 <b className="text-ink">{user.donatable.toLocaleString()}</b>
        </p>
        {user.dailyBoxes > 0 && (
          <DailyBoxButton
            count={user.dailyBoxes}
            onOpened={(r) => {
              applyBalance(r.balance)
              setShown({ title: '일일 접속 상자', items: [r.result], dupCoins: r.result.coins })
            }}
          />
        )}
      </section>

      <div className="segmented mb-4" role="tablist" aria-label="상점">
        {TABS.map(([t, label]) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => go(t)}>
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <p className="mb-4 rounded-control bg-brand-soft px-4 py-3 text-sm font-medium text-brand-ink" role="status">
          {notice}
        </p>
      )}

      {tab === 'exchange' && (
        <ExchangePanel
          user={user}
          prefill={Number(params.get('need')) || 0}
          shortfall={Number(params.get('short')) || 0}
          back={params.get('back') === 'gacha'}
          onExchanged={(coins, b) => {
            applyBalance(b)
            if (params.get('back') === 'gacha') {
              setNotice(`${coins.toLocaleString()}코인으로 교환했어요. 이제 뽑을 수 있어요!`)
              go('gacha')
            } else setNotice(`${coins.toLocaleString()}코인으로 교환했어요.`)
          }}
          onCharge={() => go('charge')}
        />
      )}
      {tab === 'gacha' && (
        <GachaPanel
          user={user}
          onResult={(title, out, newAnimals) => {
            setNotice(null)
            applyBalance(out.balance, newAnimals)
            setShown({ title, items: out.results, dupCoins: out.dupCoins })
          }}
          onShortfall={(short) => go('exchange', { need: String(diamondsFor(short)), short: String(short), back: 'gacha' })}
        />
      )}
      {tab === 'charge' && <ChargePanel onDiamonds={(d) => onUserPatch({ diamonds: d })} />}

      {shown && <ResultsModal {...shown} onClose={() => setShown(null)} />}
    </div>
  )
}

/* ---------------------------------------------------------------------------
   일일 상자 (받기만 하고 못 연 상자)
--------------------------------------------------------------------------- */
function DailyBoxButton({ count, onOpened }: { count: number; onOpened: (r: BoxOpen) => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          onOpened(await api.post<BoxOpen>('/rewards/box', {}))
        } finally {
          setBusy(false)
        }
      }}
      className="btn-secondary min-h-10 w-full gap-2 sm:w-auto"
    >
      <PixelArt sprite={GIFTS[0]} scale={2} /> 일일 접속 상자 열기 <span className="text-ink-subtle">({count})</span>
    </button>
  )
}

/* ---------------------------------------------------------------------------
   코인 뽑기
--------------------------------------------------------------------------- */
function GachaPanel({
  user,
  onResult,
  onShortfall,
}: {
  user: Me
  onResult: (title: string, out: DrawOutcome, newAnimals: string[]) => void
  onShortfall: (shortfall: number) => void
}) {
  const [busy, setBusy] = useState<1 | 10 | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lack, setLack] = useState<{ count: 1 | 10; shortfall: number } | null>(null)
  const [picking, setPicking] = useState(false)
  const picks = Math.floor(user.pity / PITY_TARGET)
  const progress = Math.min(user.pity, PITY_TARGET)

  const draw = async (count: 1 | 10) => {
    setError(null)
    // 부족하면 서버에 보내기 전에 바로 안내 (서버도 같은 검사를 함)
    if (user.coins < DRAW_PRICE[count]) return setLack({ count, shortfall: DRAW_PRICE[count] - user.coins })
    setBusy(count)
    try {
      const out = await api.post<DrawOutcome>('/shop/draw', { count })
      const newAnimals = out.results.filter((r) => r.kind === 'animal' && !r.duplicate).map((r) => r.id)
      onResult(count === 1 ? '코인 상자 1회' : '코인 상자 10회', out, newAnimals)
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
            <p className="text-sm text-ink-muted">동물 친구 또는 액세서리가 하나 나와요. 이미 가진 것이 나오면 코인으로 돌려드려요.</p>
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
              <PixelArt sprite={COIN} scale={2} /> {DRAW_PRICE[10].toLocaleString()}코인 · 동물 1마리 이상
            </span>
          </button>
        </div>
        {error && <p className="alert-error mt-3">{error}</p>}

        {/* SSR 동물 선택 */}
        <div className="mt-5 rounded-card bg-surface-muted p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold">
              SSR 동물 선택까지{' '}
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
            aria-label="SSR 동물 선택까지"
          >
            <span style={{ width: `${(progress / PITY_TARGET) * 100}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink-subtle">
            코인 상자를 {PITY_TARGET}번 열 때마다 달빛 고양이 · 별빛 토끼 중 하나를 골라 받아요. 남은 횟수는 이어져요.
          </p>
          <button type="button" className="btn-primary mt-3 w-full" disabled={picks < 1} onClick={() => setPicking(true)}>
            SSR 동물 선택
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
            onResult('SSR 동물 선택', out, out.results[0].duplicate ? [] : [out.results[0].id])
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
              <th className="py-1 text-right font-semibold">동물</th>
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
          10회 뽑기에서 10개가 모두 액세서리면 마지막 결과를 동물로 바꿔 드려요(N·R·SR·SSR = 21:6:2:1).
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
              <th className="py-1 text-right font-semibold">코인 상자 동물</th>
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
    <Modal title="SSR 동물 선택" onClose={onClose}>
      <p className="mb-3 text-sm text-ink-muted">함께할 SSR 동물을 골라 주세요. 누적 횟수는 {PITY_TARGET}회만 빠지고 나머지는 남아요.</p>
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

/* ---------------------------------------------------------------------------
   결과
--------------------------------------------------------------------------- */
function ResultsModal({ title, items, dupCoins, onClose }: { title: string; items: DrawResult[]; dupCoins: number; onClose: () => void }) {
  const many = items.length > 1
  return (
    <Modal title={`${title} 결과`} onClose={onClose}>
      <ul className={`grid gap-2 ${many ? 'grid-cols-3 sm:grid-cols-5' : 'mx-auto max-w-[12rem] grid-cols-1'}`}>
        {items.map((r, i) => (
          <li
            key={i}
            className={`relative flex animate-pop-in flex-col items-center gap-1 rounded-card border p-2 pb-2.5 text-center ${
              r.duplicate ? 'border-line bg-surface' : 'border-brand bg-brand-soft/40'
            }`}
            style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'backwards' }}
          >
            <span
              className={`absolute top-1 right-1 rounded-full px-1.5 py-px text-[9px] font-bold ${r.duplicate ? 'bg-surface-sunken text-ink-subtle' : 'bg-brand text-on-brand'}`}
            >
              {r.duplicate ? '중복' : 'NEW'}
            </span>
            <span className="grid h-20 place-items-end">
              <ItemArt kind={r.kind as ItemKind} id={r.id} size={many ? 72 : 120} />
            </span>
            <span className="text-[11px] leading-tight font-bold">{itemName(r.kind, r.id)}</span>
            <span className="flex flex-wrap items-center justify-center gap-1">
              <RarityBadge rarity={r.rarity} small />
              <span className="text-[10px] text-ink-subtle">{r.kind === 'animal' ? '동물' : '액세서리'}</span>
            </span>
            {r.duplicate && <span className="text-[11px] font-semibold text-point-orange-ink">+{r.coins}코인</span>}
            {isPlaceholder(r.kind, r.id) && <span className="text-[9px] text-ink-subtle">임시 그림</span>}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-center gap-2 rounded-control bg-point-orange-soft px-4 py-3 text-point-orange-ink">
        <PixelArt sprite={COIN} scale={2} />
        <span className="text-sm font-semibold">중복 보상</span>
        <span className="text-lg font-extrabold">+{dupCoins.toLocaleString()}</span>
        <span className="text-sm font-semibold">코인</span>
      </div>
      <button type="button" className="btn-primary mt-4 w-full" onClick={onClose}>
        확인
      </button>
    </Modal>
  )
}

/* ---------------------------------------------------------------------------
   코인 교환
--------------------------------------------------------------------------- */
function ExchangePanel({
  user,
  prefill,
  shortfall,
  back,
  onExchanged,
  onCharge,
}: {
  user: Me
  prefill: number
  shortfall: number
  back: boolean
  onExchanged: (coins: number, b: Balance) => void
  onCharge: () => void
}) {
  const [value, setValue] = useState(prefill > 0 ? String(prefill) : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const n = /^\d+$/.test(value) ? Number(value) : 0
  const enough = n <= user.diamonds

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (n < 1 || !enough || busy) return
    setBusy(true)
    setError(null)
    try {
      const r = await api.post<{ coins: number; balance: Balance }>('/shop/exchange', { diamonds: n })
      setValue('')
      onExchanged(r.coins, r.balance)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card max-w-xl p-5" aria-labelledby="exchange-title">
      <h2 id="exchange-title" className="text-lg font-bold">
        코인 교환
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        다이아 1개를 {COINS_PER_DIAMOND}코인으로 바꿔요. 교환한 코인은 보호소 기부에는 쓸 수 없어요.
      </p>
      {back && shortfall > 0 && (
        <p className="mt-3 rounded-control bg-point-orange-soft px-3 py-2.5 text-sm text-point-orange-ink">
          뽑기에 <b>{shortfall.toLocaleString()}코인</b>이 부족해서 필요한 다이아 <b>{diamondsFor(shortfall)}개</b>를 미리 넣어 두었어요.
          교환하면 뽑기 화면으로 돌아가요.
        </p>
      )}
      <form onSubmit={submit} className="mt-4 space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-ink-muted">사용할 다이아</span>
          <div className="flex items-center gap-2">
            <input
              className="input tabular-nums"
              inputMode="numeric"
              value={value}
              onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, '').slice(0, 7))}
              placeholder="0"
              aria-describedby="exchange-preview"
            />
            <button
              type="button"
              className="btn-ghost shrink-0 text-xs"
              onClick={() => setValue(String(user.diamonds))}
              disabled={user.diamonds < 1}
            >
              전부
            </button>
          </div>
        </label>
        <p id="exchange-preview" className="flex items-center gap-2 rounded-control bg-surface-muted px-3 py-3 text-sm" aria-live="polite">
          <DiamondIcon /> {n.toLocaleString()} → <PixelArt sprite={COIN} scale={2} />
          <b className="text-base tabular-nums">{(n * COINS_PER_DIAMOND).toLocaleString()}코인</b> 받아요
        </p>
        {!enough && (
          <p className="text-sm text-danger">
            다이아가 {(n - user.diamonds).toLocaleString()}개 부족해요.{' '}
            <button type="button" className="font-semibold underline" onClick={onCharge}>
              다이아 충전
            </button>
          </p>
        )}
        {error && <p className="alert-error">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={n < 1 || !enough || busy}>
          {busy ? '교환 중…' : n > 0 ? `${n.toLocaleString()}다이아 교환하기` : '교환하기'}
        </button>
      </form>
    </section>
  )
}

/* ---------------------------------------------------------------------------
   다이아 충전 (결제 연동 전 — 상품만 표시)
--------------------------------------------------------------------------- */
function ChargePanel({ onDiamonds }: { onDiamonds: (d: number) => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <section aria-labelledby="charge-title">
      <h2 id="charge-title" className="sr-only">
        다이아 충전
      </h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        {DIAMOND_PRODUCTS.map((p) => (
          <li key={p.diamonds} className="card flex flex-col items-center gap-2 p-5 text-center">
            <DiamondIcon size={36} />
            <p className="text-xl font-extrabold tabular-nums">{p.diamonds.toLocaleString()}개</p>
            <p className="text-sm text-ink-muted tabular-nums">{p.price.toLocaleString()}원</p>
            <button type="button" className="btn-secondary mt-1 w-full" disabled title="결제 연동을 준비하고 있어요">
              결제 준비 중
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-subtle">다이아 결제는 준비 중이에요. 다이아 특별 상자도 곧 추가될 예정이에요.</p>
      {import.meta.env.DEV && (
        <button
          type="button"
          className="btn-ghost mt-3 text-xs"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              onDiamonds((await api.post<{ diamonds: number }>('/dev/diamonds', {})).diamonds)
            } finally {
              setBusy(false)
            }
          }}
        >
          🛠 테스트용 다이아 +100 (로컬 개발 전용)
        </button>
      )}
    </section>
  )
}
