import { useState } from 'react'
import { PixelArt } from '../../components/Pixel'
import { COIN } from '../../components/rewardSprites'
import { api, type Balance, type Me } from '../../lib/api'
import { COINS_PER_DIAMOND, diamondsFor } from '../../lib/shop'
import { DiamondIcon } from './shared'

/* ---------------------------------------------------------------------------
   코인 교환
--------------------------------------------------------------------------- */
export function ExchangePanel({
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
