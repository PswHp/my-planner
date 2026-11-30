import { useEffect, useState } from 'react'
import { ANIMALS, findAnimal, type Animal } from '../lib/animals'
import { api, type AccessoryCollection, type Rarity } from '../lib/api'
import { Modal } from './Modal'
import { AnimalArt, GRASS, PixelArt, PixelStrip } from './Pixel'
import { ACCESSORY_SPRITES, UNKNOWN_ACCESSORY } from './rewardSprites'

/* ==========================================================================
   꾸미기 — 동물 / 액세서리 / 배경
   대시보드의 '꾸미기' 창과 '나의 동물' 페이지가 같은 화면을 씁니다.
   지금 실제로 되는 것: 대표 동물 고르기(N등급 7마리), 모은 액세서리 보기.
   액세서리 착용 · 배경 바꾸기 · R등급 이상 동물은 준비 중.
========================================================================== */
const RARITIES: Rarity[] = ['N', 'R', 'SR', 'SSR']
const RARITY_LABEL = { N: '일반', R: '레어', SR: '슈퍼 레어', SSR: '스페셜' } as const

export function RarityBadge({ rarity, small = false }: { rarity: Rarity; small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-extrabold text-white ${small ? 'px-1.5 py-px text-[10px]' : 'px-2 py-0.5 text-[11px]'}`}
      style={{ background: `var(--color-rarity-${rarity.toLowerCase()})` }}
    >
      {rarity} {!small && <span className="font-semibold opacity-90">· {RARITY_LABEL[rarity]}</span>}
    </span>
  )
}

/** 준비 중 표시 칸 */
function SoonCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`grid place-items-center rounded-card border border-dashed border-line-strong p-4 text-center text-xs text-ink-subtle ${className}`}
    >
      {children}
    </div>
  )
}

/* ---------------------------------------------------------------------------
   동물
--------------------------------------------------------------------------- */
/** 대표 동물 저장 (PATCH /api/me) */
function useChooseAnimal(current: string, onChange: (animal: string) => void) {
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const choose = async (id: string) => {
    if (id === current || saving) return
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
  return { saving, error, choose }
}

function AnimalCard({
  a,
  selected,
  busy,
  disabled,
  onChoose,
}: {
  a: Animal
  selected: boolean
  busy: boolean
  disabled: boolean
  onChoose: () => void
}) {
  return (
    <button
      type="button"
      onClick={onChoose}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${a.name}${selected ? ' (함께하는 중)' : ' 고르기'}`}
      className={`group relative flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-card border bg-surface p-2 pb-2.5 transition disabled:cursor-wait ${
        selected ? 'border-brand ring-2 ring-brand' : 'border-line hover:-translate-y-0.5 hover:shadow-raised'
      }`}
    >
      {selected && (
        <span className="absolute top-1.5 right-1.5 z-10 rounded-full bg-brand px-1.5 py-px text-[10px] font-bold text-on-brand">
          함께하는 중
        </span>
      )}
      <span
        className={`grid h-24 w-full place-items-end justify-center rounded-[12px] pb-2 transition ${
          selected ? 'bg-brand-soft' : 'bg-surface-muted group-hover:bg-brand-soft/60'
        }`}
      >
        <AnimalArt animal={a.id} height={76} className={busy ? 'animate-bob opacity-70' : ''} />
      </span>
      <span className="text-sm font-bold">{a.name}</span>
    </button>
  )
}

function AnimalsTab({ current, onChange }: { current: string; onChange: (animal: string) => void }) {
  const selectedId = findAnimal(current).id
  const { saving, error, choose } = useChooseAnimal(selectedId, onChange)
  return (
    <div className="space-y-5">
      {error && <p className="alert-error">{error}</p>}
      {RARITIES.map((rarity) => {
        const list = ANIMALS.filter((a) => a.rarity === rarity)
        return (
          <section key={rarity} aria-label={`${RARITY_LABEL[rarity]} 등급 동물`}>
            <div className="mb-2 flex items-center gap-2">
              <RarityBadge rarity={rarity} />
              <span className="text-xs text-ink-subtle">{list.length > 0 ? `${list.length}마리 · 모두 기본 제공` : '준비 중'}</span>
            </div>
            {list.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {list.map((a) => (
                  <li key={a.id}>
                    <AnimalCard
                      a={a}
                      selected={a.id === selectedId}
                      busy={saving === a.id}
                      disabled={!!saving}
                      onChoose={() => choose(a.id)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <SoonCard className="h-16">더 특별한 동물 친구들이 곧 찾아와요</SoonCard>
            )}
          </section>
        )
      })}
    </div>
  )
}

/* ---------------------------------------------------------------------------
   액세서리 — 모은 것 보기 (착용은 준비 중)
--------------------------------------------------------------------------- */
function AccessoriesTab() {
  const [data, setData] = useState<AccessoryCollection | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    api
      .get<AccessoryCollection>('/accessories')
      .then(setData)
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <p className="alert-error">{error}</p>
  if (!data) return <p className="py-10 text-center text-sm text-ink-subtle">불러오는 중…</p>

  return (
    <div className="space-y-4">
      <p className="rounded-control bg-surface-muted px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
        액세서리는 <b className="text-ink">매일 접속 보상</b>으로 모아요. 동물에게 씌워 보는 <b className="text-ink">착용 기능은 준비 중</b>
        이에요.
      </p>
      <p className="text-sm font-bold">
        모은 액세서리{' '}
        <span className="text-brand">
          {data.owned.length} / {data.total}
        </span>
      </p>
      {RARITIES.map((rarity) => {
        const owned = data.owned.filter((a) => a.rarity === rarity)
        const { total } = data.byRarity[rarity]
        if (total === 0) return null
        return (
          <section key={rarity}>
            <div className="mb-2 flex items-center gap-2">
              <RarityBadge rarity={rarity} />
              <span className="text-xs text-ink-subtle">
                {owned.length} / {total}
              </span>
            </div>
            <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {owned.map((a) => (
                <li
                  key={a.id}
                  title={a.description}
                  className="flex flex-col items-center gap-1.5 rounded-card border border-line bg-surface px-1 py-2.5 text-center"
                >
                  <span className="grid h-12 place-items-center">
                    <PixelArt sprite={ACCESSORY_SPRITES[a.id] ?? UNKNOWN_ACCESSORY} scale={3} label={a.name} />
                  </span>
                  <span className="text-[11px] leading-tight font-semibold">{a.name}</span>
                </li>
              ))}
              {Array.from({ length: total - owned.length }, (_, i) => (
                <li
                  key={`unknown-${i}`}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-card border border-dashed border-line-strong px-1 py-2.5 text-center text-ink-subtle"
                  aria-label="아직 못 모은 액세서리"
                >
                  <span className="grid h-12 place-items-center text-2xl font-extrabold">?</span>
                  <span className="text-[11px]">???</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

/* ---------------------------------------------------------------------------
   배경 — 지금은 기본 배경만 (바꾸기는 준비 중)
--------------------------------------------------------------------------- */
const BACKGROUNDS: { id: string; name: string; sky: string; ready: boolean }[] = [
  { id: 'day', name: '맑은 낮', sky: 'linear-gradient(to bottom, var(--color-sky), var(--color-sky-end))', ready: true },
  { id: 'sunset', name: '노을', sky: 'linear-gradient(to bottom, #f6b27a, #f7d9a8)', ready: false },
  { id: 'night', name: '별밤', sky: 'linear-gradient(to bottom, #1f2a4d, #3c4a7a)', ready: false },
  { id: 'blossom', name: '벚꽃', sky: 'linear-gradient(to bottom, #fbd3e0, #fdeef3)', ready: false },
]

function BackgroundsTab({ animal }: { animal: string }) {
  return (
    <div className="space-y-4">
      <p className="rounded-control bg-surface-muted px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
        동물이 지내는 풍경을 바꿀 수 있게 될 거예요. 지금은 <b className="text-ink">맑은 낮</b> 배경만 쓸 수 있어요.
      </p>
      <ul className="grid grid-cols-2 gap-2.5">
        {BACKGROUNDS.map((bg) => (
          <li key={bg.id}>
            <div
              aria-label={`${bg.name}${bg.ready ? ' (사용 중)' : ' (준비 중)'}`}
              className={`overflow-hidden rounded-card border ${bg.ready ? 'border-brand ring-2 ring-brand' : 'border-line opacity-80'}`}
            >
              <div className="relative h-24" style={{ background: bg.sky }}>
                <PixelStrip sprite={GRASS} scale={2} className="absolute inset-x-0 bottom-0" />
                <div className={`absolute bottom-[6px] left-1/2 -translate-x-1/2 ${bg.ready ? '' : 'opacity-40 grayscale'}`}>
                  <AnimalArt animal={animal} height={56} />
                </div>
                {!bg.ready && (
                  <span className="absolute top-2 right-2 rounded-full bg-surface/90 px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                    준비 중
                  </span>
                )}
              </div>
              <p className="flex items-center justify-between bg-surface px-2.5 py-2 text-xs font-semibold">
                {bg.name}
                {bg.ready && <span className="text-[10px] font-bold text-brand">사용 중</span>}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------------------------------------------------------------------------
   탭 묶음 + 창
--------------------------------------------------------------------------- */
type Tab = 'animals' | 'accessories' | 'backgrounds'
const TABS: [Tab, string][] = [
  ['animals', '동물'],
  ['accessories', '액세서리'],
  ['backgrounds', '배경'],
]

export function DecoratePanel({ animal, onAnimalChange }: { animal: string; onAnimalChange: (animal: string) => void }) {
  const [tab, setTab] = useState<Tab>('animals')
  return (
    <div>
      <div className="segmented mb-4" role="tablist" aria-label="꾸미기">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'animals' && <AnimalsTab current={animal} onChange={onAnimalChange} />}
        {tab === 'accessories' && <AccessoriesTab />}
        {tab === 'backgrounds' && <BackgroundsTab animal={animal} />}
      </div>
    </div>
  )
}

/** 대시보드의 '꾸미기' 창 */
export function DecorateModal({
  animal,
  onAnimalChange,
  onClose,
}: {
  animal: string
  onAnimalChange: (animal: string) => void
  onClose: () => void
}) {
  return (
    <Modal title="꾸미기" onClose={onClose}>
      <DecoratePanel animal={animal} onAnimalChange={onAnimalChange} />
    </Modal>
  )
}
