import { useEffect, useState } from 'react'
import { canWear, findAccessoryInfo, SLOT_DISPLAY, SLOT_LABEL, sortOutfit, type Slot } from '../lib/accessories'
import { ANIMALS, findAnimal, type Animal } from '../lib/animals'
import { api, type AccessoryCollection, type Rarity } from '../lib/api'
import { RARITY_LABEL, RarityBadge } from './Items'
import { Modal } from './Modal'
import { AccessoryIcon, AnimalArt, GRASS, PixelStrip } from './Pixel'

export { RarityBadge }

/* ==========================================================================
   꾸미기 — 동물 / 액세서리 / 배경
   대시보드의 '꾸미기' 창과 '나의 동물' 페이지가 같은 화면을 씁니다.
   동물: 가진 동물 중 대표 고르기 (기본 4마리, 나머지는 상점 뽑기 · SSR 선택) — 없는 동물은 잠긴 카드로 이름 · 등급만
   액세서리: 모은 것 착용 (부위별 하나씩, 동물마다 따로 저장) / 배경: 준비 중
========================================================================== */
const RARITIES: Rarity[] = ['N', 'R', 'SR', 'SSR']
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
  outfit,
  selected,
  busy,
  disabled,
  onChoose,
}: {
  a: Animal
  outfit?: string[]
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
        <AnimalArt animal={a.id} outfit={outfit} height={80} className={busy ? 'animate-bob opacity-70' : ''} />
      </span>
      <span className="text-sm font-bold">{a.name}</span>
      <RarityBadge rarity={a.rarity} small />
    </button>
  )
}

/** 아직 없는 동물 — 흐린 그림 + 이름 · 등급 (뽑기로 만날 수 있음) */
function LockedAnimalCard({ a }: { a: Animal }) {
  return (
    <div
      className="relative flex w-full flex-col items-center gap-1.5 rounded-card border border-dashed border-line-strong p-2 pb-2.5"
      aria-label={`${a.name} (아직 없음, 상점 뽑기로 만날 수 있어요)`}
    >
      <span className="absolute top-1.5 right-1.5 z-10 rounded-full bg-surface-sunken px-1.5 py-px text-[10px] font-bold text-ink-subtle">
        🔒 미보유
      </span>
      <span className="grid h-24 w-full place-items-end justify-center rounded-[12px] bg-surface-muted pb-2">
        <AnimalArt animal={a.id} height={80} className="opacity-40 grayscale" />
      </span>
      <span className="text-sm font-bold text-ink-muted">{a.name}</span>
      <RarityBadge rarity={a.rarity} small />
    </div>
  )
}

function AnimalsTab({
  current,
  owned,
  outfits,
  onChange,
}: {
  current: string
  owned: string[]
  outfits: Outfits
  onChange: (animal: string) => void
}) {
  const selectedId = findAnimal(current).id
  const { saving, error, choose } = useChooseAnimal(selectedId, onChange)
  return (
    <div className="space-y-5">
      {error && <p className="alert-error">{error}</p>}
      {RARITIES.map((rarity) => {
        const list = ANIMALS.filter((a) => a.rarity === rarity)
        const have = list.filter((a) => owned.includes(a.id)).length
        return (
          <section key={rarity} aria-label={`${RARITY_LABEL[rarity]} 등급 데일루미`}>
            <div className="mb-2 flex items-center gap-2">
              <RarityBadge rarity={rarity} />
              <span className="text-xs text-ink-subtle">
                {list.length === 0
                  ? '준비 중'
                  : have === list.length
                    ? `${list.length}마리 모두 함께해요`
                    : `${have} / ${list.length}마리 · 상점 뽑기로 만나요`}
              </span>
            </div>
            {list.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {list.map((a) => (
                  <li key={a.id}>
                    {owned.includes(a.id) ? (
                      <AnimalCard
                        outfit={outfits[a.id]}
                        a={a}
                        selected={a.id === selectedId}
                        busy={saving === a.id}
                        disabled={!!saving}
                        onChoose={() => choose(a.id)}
                      />
                    ) : (
                      <LockedAnimalCard a={a} />
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <SoonCard className="h-16">더 특별한 데일루미들이 곧 찾아와요</SoonCard>
            )}
          </section>
        )
      })}
    </div>
  )
}

/* ---------------------------------------------------------------------------
   액세서리 — 모은 것을 지금 동물에게 착용 (부위별 하나씩, 동물마다 따로 저장)
--------------------------------------------------------------------------- */
type Owned = AccessoryCollection['owned'][number]

function AccessoriesTab({ animal, outfit, onOutfitsChange }: { animal: string; outfit: string[]; onOutfitsChange: (o: Outfits) => void }) {
  const [data, setData] = useState<AccessoryCollection | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [category, setCategory] = useState<'all' | Slot>('all')
  const animalName = findAnimal(animal).name

  useEffect(() => {
    api
      .get<AccessoryCollection>('/accessories')
      .then(setData)
      .catch((e) => setError(e.message))
  }, [])

  const wornBySlot = new Map(sortOutfit(outfit).map((a) => [a.slot, a.id]))

  const save = async (slot: Slot, accessory: string | null, key: string) => {
    if (saving) return
    setSaving(key)
    setError(null)
    try {
      const r = await api.put<{ outfits: Outfits }>('/equips', { animal, slot, accessory })
      onOutfitsChange(r.outfits)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(null)
    }
  }
  const toggle = (a: Owned) => save(a.slot, wornBySlot.get(a.slot) === a.id ? null : a.id, a.id)

  if (!data)
    return error ? <p className="alert-error">{error}</p> : <p className="py-10 text-center text-sm text-ink-subtle">불러오는 중…</p>

  return (
    <div className="space-y-4">
      {/* 미리보기 + 부위별 착용 상태 */}
      <div className="flex items-center gap-3 rounded-card bg-gradient-to-b from-sky to-sky-end p-3">
        <AnimalArt animal={animal} outfit={outfit} height={120} label={animalName} />
        <ul className="grid min-w-0 flex-1 grid-cols-1 gap-1.5 sm:grid-cols-2" aria-label={`${animalName}의 착용 상태`}>
          {SLOT_DISPLAY.map((slot) => {
            const id = wornBySlot.get(slot)
            const info = id ? findAccessoryInfo(id) : undefined
            return (
              <li key={slot} className="flex min-h-9 items-center gap-1.5 rounded-control bg-surface/90 px-2 py-1 text-xs">
                <span className="w-7 shrink-0 font-semibold text-ink-subtle">{SLOT_LABEL[slot]}</span>
                {info ? (
                  <>
                    <AccessoryIcon id={info.id} size={20} />
                    <span className="min-w-0 flex-1 truncate font-semibold">{info.name}</span>
                    <button
                      type="button"
                      onClick={() => save(slot, null, `off-${slot}`)}
                      disabled={!!saving}
                      aria-label={`${info.name} 벗기`}
                      className="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-full text-ink-subtle transition hover:bg-surface-hover hover:text-ink"
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </>
                ) : (
                  <span className="text-ink-subtle">—</span>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      {error && <p className="alert-error">{error}</p>}

      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-bold">
          모은 액세서리{' '}
          <span className="text-brand">
            {data.owned.length} / {data.total}
          </span>
        </p>
        <p className="text-xs text-ink-subtle">눌러서 입히기 · 다시 누르면 벗기기</p>
      </div>

      {data.owned.length === 0 && (
        <p className="rounded-control bg-surface-muted px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
          아직 모은 액세서리가 없어요. <b className="text-ink">매일 접속 보상</b>으로 하나씩 모을 수 있어요.
        </p>
      )}

      {/* 부위 카테고리 */}
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="부위">
        {(['all', ...SLOT_DISPLAY] as const).map((key) => {
          const count = key === 'all' ? { owned: data.owned.length, total: data.total } : data.bySlot[key]
          const active = category === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(key)}
              className={`flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
                active ? 'bg-brand text-on-brand shadow-card' : 'bg-surface-muted text-ink-muted hover:bg-surface-hover hover:text-ink'
              }`}
            >
              {key === 'all' ? '전체' : SLOT_LABEL[key]}
              <span className={`tabular-nums ${active ? 'opacity-80' : 'text-ink-subtle'}`}>
                {count.owned}/{count.total}
              </span>
            </button>
          )
        })}
      </div>

      {(category === 'all' ? SLOT_DISPLAY : [category]).map((slot) => {
        const owned = data.owned.filter((a) => a.slot === slot)
        const { total } = data.bySlot[slot]
        if (total === 0) return null
        const wornInfo = wornBySlot.get(slot) ? findAccessoryInfo(wornBySlot.get(slot)!) : undefined
        return (
          <section key={slot} aria-label={`${SLOT_LABEL[slot]} 액세서리`}>
            <div className="mb-2 flex items-center gap-2">
              <h3 className="text-sm font-bold">{SLOT_LABEL[slot]}</h3>
              <span className="text-xs text-ink-subtle tabular-nums">
                {owned.length} / {total}
              </span>
              {wornInfo && <span className="ml-auto text-[11px] font-semibold text-brand-ink">착용 중 · {wornInfo.name}</span>}
            </div>
            <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {owned.map((a) => {
                const info = findAccessoryInfo(a.id)
                const wearable = !!info && canWear(info, animal)
                const worn = wornBySlot.get(a.slot) === a.id
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => toggle(a)}
                      disabled={!wearable || !!saving}
                      aria-pressed={worn}
                      title={wearable ? a.description : `${animalName}는 착용할 수 없어요`}
                      className={`relative flex w-full cursor-pointer flex-col items-center gap-1 rounded-card border bg-surface px-1 pt-2.5 pb-2 text-center transition disabled:cursor-not-allowed ${
                        worn ? 'border-brand ring-2 ring-brand' : 'border-line hover:-translate-y-0.5 hover:shadow-card'
                      } ${wearable ? '' : 'opacity-40'} ${saving === a.id ? 'animate-pulse' : ''}`}
                    >
                      {worn && (
                        <span className="absolute top-1 right-1 rounded-full bg-brand px-1.5 py-px text-[9px] font-bold text-on-brand">
                          착용
                        </span>
                      )}
                      <AccessoryIcon id={a.id} size={44} label={a.name} />
                      <span className="text-[11px] leading-tight font-semibold">{a.name}</span>
                      <RarityBadge rarity={a.rarity} small />
                    </button>
                  </li>
                )
              })}
              {Array.from({ length: total - owned.length }, (_, i) => (
                <li
                  key={`unknown-${i}`}
                  className="flex flex-col items-center justify-center gap-1 rounded-card border border-dashed border-line-strong px-1 pt-2.5 pb-2 text-center text-ink-subtle"
                  aria-label="아직 못 모은 액세서리"
                >
                  <span className="grid h-11 place-items-center text-2xl font-extrabold">?</span>
                  <span className="text-[11px]">???</span>
                  <span className="text-[10px]">&nbsp;</span>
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

function BackgroundsTab({ animal, outfit }: { animal: string; outfit: string[] }) {
  return (
    <div className="space-y-4">
      <p className="rounded-control bg-surface-muted px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
        데일루미가 지내는 풍경을 바꿀 수 있게 될 거예요. 지금은 <b className="text-ink">맑은 낮</b> 배경만 쓸 수 있어요.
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
                  <AnimalArt animal={animal} outfit={outfit} height={60} />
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
  ['animals', '데일루미'],
  ['accessories', '액세서리'],
  ['backgrounds', '배경'],
]

export type Outfits = Record<string, string[]>

interface DecorateProps {
  animal: string
  /** 가진 동물 id */
  owned: string[]
  outfits: Outfits
  onAnimalChange: (animal: string) => void
  onOutfitsChange: (outfits: Outfits) => void
}

export function DecoratePanel({ animal, owned, outfits, onAnimalChange, onOutfitsChange }: DecorateProps) {
  const [tab, setTab] = useState<Tab>('animals')
  const id = findAnimal(animal).id
  const outfit = outfits[id] ?? []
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
        {tab === 'animals' && <AnimalsTab current={id} owned={owned} outfits={outfits} onChange={onAnimalChange} />}
        {tab === 'accessories' && <AccessoriesTab animal={id} outfit={outfit} onOutfitsChange={onOutfitsChange} />}
        {tab === 'backgrounds' && <BackgroundsTab animal={id} outfit={outfit} />}
      </div>
    </div>
  )
}

/** 대시보드의 '꾸미기' 창 */
export function DecorateModal({ onClose, ...props }: DecorateProps & { onClose: () => void }) {
  return (
    <Modal title="꾸미기" onClose={onClose}>
      <DecoratePanel {...props} />
    </Modal>
  )
}
