import { useState } from 'react'
import { ANIMALS, findAnimal } from '../lib/animals'
import { api } from '../lib/api'
import { Modal } from './Modal'
import { AnimalArt } from './Pixel'

const RARITY_LABEL = { N: '일반', R: '레어', SR: '슈퍼 레어', SSR: '스페셜' } as const

export function RarityBadge({ rarity }: { rarity: keyof typeof RARITY_LABEL }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white"
      style={{ background: `var(--color-rarity-${rarity.toLowerCase()})` }}
    >
      {rarity} <span className="font-semibold opacity-90">· {RARITY_LABEL[rarity]}</span>
    </span>
  )
}

/** 대표 동물 저장 (PATCH /api/me) — 저장 중 · 오류 상태 포함 */
export function useChooseAnimal(current: string, onChange: (animal: string) => void) {
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const choose = async (id: string) => {
    if (id === current || saving) return false
    setSaving(id)
    setError(null)
    try {
      const r = await api.patch<{ animal: string }>('/me', { animal: id })
      onChange(r.animal)
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setSaving(null)
    }
  }
  return { saving, error, choose }
}

/** 동물 카드 목록 — '나의 동물' 페이지와 바꾸기 창에서 함께 사용 */
export function AnimalGrid({
  current,
  saving,
  onChoose,
  compact = false,
}: {
  current: string
  saving: string | null
  onChoose: (id: string) => void
  compact?: boolean
}) {
  const selectedId = findAnimal(current).id
  return (
    <ul className={`grid gap-3 ${compact ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
      {ANIMALS.map((a) => {
        const selected = a.id === selectedId
        const busy = saving === a.id
        return (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => onChoose(a.id)}
              disabled={!!saving}
              aria-pressed={selected}
              aria-label={`${a.name}${selected ? ' (함께하는 중)' : ' 고르기'}`}
              className={`group relative flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-card border bg-surface transition disabled:cursor-wait ${
                compact ? 'p-2 pb-2.5' : 'p-3 pb-4 shadow-card'
              } ${selected ? 'border-brand ring-2 ring-brand' : 'border-line hover:-translate-y-0.5 hover:shadow-raised'}`}
            >
              {selected && (
                <span
                  className={`absolute z-10 rounded-full bg-brand font-bold text-on-brand ${
                    compact ? 'top-1.5 right-1.5 px-1.5 py-px text-[10px]' : 'top-2.5 right-2.5 px-2 py-0.5 text-[11px]'
                  }`}
                >
                  {compact ? '선택됨' : '함께하는 중'}
                </span>
              )}
              <span
                className={`grid w-full place-items-end justify-center rounded-[12px] pb-2 transition ${compact ? 'h-24' : 'h-32'} ${
                  selected ? 'bg-brand-soft' : 'bg-surface-muted group-hover:bg-brand-soft/60'
                }`}
              >
                <AnimalArt animal={a.id} height={compact ? 76 : 104} className={busy ? 'animate-bob opacity-70' : ''} />
              </span>
              <span className={`font-bold ${compact ? 'text-sm' : 'text-[15px]'}`}>{a.name}</span>
              {!compact && <RarityBadge rarity={a.rarity} />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** 대표 동물 바꾸기 창 — 고르면 바로 저장하고 닫힘 */
export function AnimalPickerModal({
  current,
  onChange,
  onClose,
}: {
  current: string
  onChange: (animal: string) => void
  onClose: () => void
}) {
  const { saving, error, choose } = useChooseAnimal(current, onChange)
  return (
    <Modal title="대표 동물 바꾸기" onClose={onClose}>
      <p className="mb-3 text-sm text-ink-muted">함께할 동물을 눌러 주세요. 언제든 다시 바꿀 수 있어요.</p>
      <AnimalGrid
        current={current}
        saving={saving}
        compact
        onChoose={async (id) => {
          if (id === findAnimal(current).id) return onClose()
          if (await choose(id)) onClose()
        }}
      />
      {error && <p className="alert-error mt-3">{error}</p>}
    </Modal>
  )
}
