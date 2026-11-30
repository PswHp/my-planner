import { useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { DIAMOND_PRODUCTS } from '../../lib/shop'
import { DiamondIcon } from './shared'

/* ---------------------------------------------------------------------------
   다이아 충전 (결제 연동 전 — 상품만 표시)
--------------------------------------------------------------------------- */
export function ChargePanel({ onDiamonds }: { onDiamonds: (d: number) => void }) {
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
      {import.meta.env.DEV && <DevDiamonds onDiamonds={onDiamonds} />}
    </section>
  )
}

/** 🛠 로컬 개발 전용 — 원하는 개수만큼 다이아 넣기 (npm run dev:local 에서만 보이고 동작) */
function DevDiamonds({ onDiamonds }: { onDiamonds: (d: number) => void }) {
  const [amount, setAmount] = useState('1000')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onDiamonds((await api.post<{ diamonds: number }>('/dev/diamonds', { amount: Number(amount) })).diamonds)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : (err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      onSubmit={submit}
      className="mt-3 flex flex-wrap items-center gap-2 rounded-control border border-dashed border-line-strong p-3 text-xs"
    >
      <span className="font-semibold text-ink-muted">🛠 테스트용 다이아 (로컬 개발 전용)</span>
      <input
        type="number"
        min={1}
        max={100000}
        step={1}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        aria-label="넣을 다이아 개수"
        className="input h-9 w-28 py-1 text-right tabular-nums"
      />
      <span className="text-ink-subtle">개</span>
      <button type="submit" className="btn-secondary h-9 min-h-0 px-3 text-xs" disabled={busy || !(Number(amount) >= 1)}>
        넣기
      </button>
      {error && <span className="w-full text-danger">{error}</span>}
    </form>
  )
}
