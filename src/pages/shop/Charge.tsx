import { useState } from 'react'
import { api } from '../../lib/api'
import { DIAMOND_PRODUCTS } from '../../lib/shop'
import { DiamondIcon } from './shared'

/* ---------------------------------------------------------------------------
   다이아 충전 (결제 연동 전 — 상품만 표시)
--------------------------------------------------------------------------- */
export function ChargePanel({ onDiamonds }: { onDiamonds: (d: number) => void }) {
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
