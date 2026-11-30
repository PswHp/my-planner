import { findAccessoryInfo } from '../lib/accessories'
import { ANIMALS } from '../lib/animals'
import type { Rarity } from '../lib/api'
import { AccessoryIcon, AnimalArt } from './Pixel'

/* ==========================================================================
   아이템(동물 · 액세서리) 공통 표시 — 뽑기 결과 · 보유 목록 · SSR 선택 · 보상 창
========================================================================== */
export const RARITY_LABEL: Record<Rarity, string> = { N: '일반', R: '레어', SR: '슈퍼 레어', SSR: '스페셜' }

export function RarityBadge({ rarity, small = false }: { rarity: Rarity; small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-extrabold whitespace-nowrap text-white ${small ? 'px-1.5 py-px text-[10px]' : 'px-2 py-0.5 text-[11px]'}`}
      style={{ background: `var(--color-rarity-${rarity.toLowerCase()})` }}
    >
      {rarity} {!small && <span className="font-semibold opacity-90">· {RARITY_LABEL[rarity]}</span>}
    </span>
  )
}

export type ItemKind = 'accessory' | 'animal'

/** 아이템 이름 (목록에 없으면 id) */
export function itemName(kind: ItemKind, id: string): string {
  return kind === 'animal' ? (ANIMALS.find((a) => a.id === id)?.name ?? id) : (findAccessoryInfo(id)?.name ?? id)
}

/** 임시 그림인지 (실제 그림으로 바꾸기 전) */
export function isPlaceholder(kind: ItemKind, id: string): boolean {
  return kind === 'animal' ? !!ANIMALS.find((a) => a.id === id)?.placeholder : !!findAccessoryInfo(id)?.placeholder
}

/** 아이템 그림 — 동물은 전신, 액세서리는 아이콘. size = 높이(px) */
export function ItemArt({ kind, id, size, className = '' }: { kind: ItemKind; id: string; size: number; className?: string }) {
  return kind === 'animal' ? (
    <AnimalArt animal={id} height={size} className={className} label={itemName(kind, id)} />
  ) : (
    <AccessoryIcon id={id} size={Math.round(size * 0.8)} className={className} label={itemName(kind, id)} />
  )
}
