import { type Balance, type Me } from '../../lib/api'

export type Patch = (patch: Partial<Me>) => void
export const balancePatch = (b: Balance): Partial<Me> => ({
  coins: b.coins,
  donatable: b.donatable,
  diamonds: b.diamonds,
  dailyBoxes: b.dailyBoxes,
  pity: b.pity,
})

export function DiamondIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3h12l4 6-10 12L2 9z" fill="#7cc6f2" stroke="#3a7fb0" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M2 9h20M9 3 7.5 9 12 21l4.5-12L15 3" fill="none" stroke="#3a7fb0" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}
