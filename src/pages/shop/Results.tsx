import { isPlaceholder, ItemArt, itemName, RarityBadge, type ItemKind } from '../../components/Items'
import { Modal } from '../../components/Modal'
import { PixelArt } from '../../components/Pixel'
import { COIN } from '../../components/rewardSprites'
import { type DrawResult } from '../../lib/api'

/* ---------------------------------------------------------------------------
   결과
--------------------------------------------------------------------------- */
export function ResultsModal({
  title,
  items,
  dupCoins,
  onClose,
}: {
  title: string
  items: DrawResult[]
  dupCoins: number
  onClose: () => void
}) {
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
              <span className="text-[10px] text-ink-subtle">{r.kind === 'animal' ? '데일루미' : '액세서리'}</span>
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
