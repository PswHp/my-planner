import { useState } from 'react'
import { PageHeader } from '../components/Layout'
import { AnimalArt, CLOUD, FLOWER, FLOWER_PINK, GRASS, PixelArt, PixelStrip, TREE } from '../components/Pixel'
import { ANIMALS, findAnimal } from '../lib/animals'
import { api, type Me } from '../lib/api'

const RARITY_LABEL = { N: '일반', R: '레어', SR: '슈퍼 레어', SSR: '스페셜' } as const

function RarityBadge({ rarity }: { rarity: keyof typeof RARITY_LABEL }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white"
      style={{ background: `var(--color-rarity-${rarity.toLowerCase()})` }}
    >
      {rarity} <span className="font-semibold opacity-90">· {RARITY_LABEL[rarity]}</span>
    </span>
  )
}

/**
 * 나의 동물 — 대표 동물 고르기
 * 지금은 N등급 7마리를 모두 기본 제공. 고르면 바로 저장되고 대시보드 · 보상 창 등에 나옵니다.
 */
export default function AnimalsPage({ user, onChange }: { user: Me; onChange: (animal: string) => void }) {
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const current = findAnimal(user.animal)

  const choose = async (id: string) => {
    if (id === current.id || saving) return
    setSaving(id)
    setError(null)
    try {
      const r = await api.patch<{ animal: string }>('/me', { animal: id })
      onChange(r.animal)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(null)
    }
  }

  return (
    <div>
      <PageHeader title="나의 동물" description="함께할 대표 동물을 골라요. 언제든 바꿀 수 있어요." />

      {error && <p className="alert-error mb-4">{error}</p>}

      {/* 지금 함께하는 동물 */}
      <section className="card mb-5 flex flex-col overflow-hidden p-0 sm:flex-row" aria-label="지금 함께하는 동물">
        <div className="relative h-48 bg-gradient-to-b from-sky to-sky-end sm:h-56 sm:w-[46%] sm:shrink-0">
          <PixelArt sprite={CLOUD} scale={3} className="absolute top-5 left-[14%] opacity-90 dark:!opacity-25" />
          <PixelArt sprite={CLOUD} scale={2} className="absolute top-10 right-[12%] opacity-80 dark:!opacity-20" />
          <PixelArt sprite={TREE} scale={4} className="absolute bottom-[14px] -left-4" />
          <PixelArt sprite={FLOWER} scale={2} className="absolute bottom-[16px] left-[30%]" />
          <PixelArt sprite={FLOWER_PINK} scale={2} className="absolute right-[14%] bottom-[16px]" />
          <PixelStrip sprite={GRASS} scale={3} className="absolute inset-x-0 bottom-0" />
          <div className="absolute bottom-[10px] left-1/2 -translate-x-1/2">
            <AnimalArt key={current.id} animal={current.id} height={128} className="animate-pop-in" label={current.name} />
          </div>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-2 p-5 sm:p-6">
          <p className="text-xs font-semibold text-ink-muted">지금 함께하는 동물</p>
          <p className="text-3xl font-extrabold tracking-tight text-brand">{current.name}</p>
          <div>
            <RarityBadge rarity={current.rarity} />
          </div>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">대시보드와 매일 접속 보상 화면에서 함께해요.</p>
        </div>
      </section>

      {/* 고르기 */}
      <section aria-labelledby="collection-title">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 id="collection-title" className="text-base font-bold">
            동물 친구들 <span className="ml-1 text-sm font-semibold text-ink-subtle">{ANIMALS.length}</span>
          </h2>
          <p className="text-xs text-ink-subtle">일반(N) 등급은 모두 기본으로 함께해요</p>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {ANIMALS.map((a) => {
            const selected = a.id === current.id
            const busy = saving === a.id
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => choose(a.id)}
                  disabled={!!saving}
                  aria-pressed={selected}
                  aria-label={`${a.name}${selected ? ' (함께하는 중)' : ' 고르기'}`}
                  className={`card group relative flex w-full cursor-pointer flex-col items-center gap-2 p-3 pb-4 transition disabled:cursor-wait ${
                    selected ? 'ring-2 ring-brand' : 'hover:-translate-y-0.5 hover:shadow-raised'
                  }`}
                >
                  {selected && (
                    <span className="absolute top-2.5 right-2.5 z-10 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-on-brand">
                      함께하는 중
                    </span>
                  )}
                  <span
                    className={`grid h-32 w-full place-items-end justify-center rounded-[12px] pb-2 transition ${
                      selected ? 'bg-brand-soft' : 'bg-surface-muted group-hover:bg-brand-soft/60'
                    }`}
                  >
                    <AnimalArt animal={a.id} height={104} className={`transition ${busy ? 'animate-bob opacity-70' : ''}`} />
                  </span>
                  <span className="text-[15px] font-bold">{a.name}</span>
                  <RarityBadge rarity={a.rarity} />
                </button>
              </li>
            )
          })}
        </ul>
        <p className="mt-4 text-center text-xs text-ink-subtle">더 높은 등급의 동물과 꾸미기는 준비 중이에요.</p>
      </section>
    </div>
  )
}
