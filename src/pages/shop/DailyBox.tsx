import { useState } from 'react'
import { PixelArt } from '../../components/Pixel'
import { GIFTS } from '../../components/rewardSprites'
import { api, type BoxOpen } from '../../lib/api'

/* ---------------------------------------------------------------------------
   일일 상자 (받기만 하고 못 연 상자)
--------------------------------------------------------------------------- */
export function DailyBoxButton({ count, onOpened }: { count: number; onOpened: (r: BoxOpen) => void }) {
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
