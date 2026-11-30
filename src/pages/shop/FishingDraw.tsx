import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { ItemArt, itemName, RarityBadge, type ItemKind } from '../../components/Items'
import { type DrawResult, type Rarity } from '../../lib/api'
import { markSoundHint, play, setSound, soundHintPending, startAmbience, startReel, useSound } from '../../lib/sound'
import './fishing.css'

/* ---------------------------------------------------------------------------
   낚시 뽑기 연출 (사용자 기획)
   달이 뜬 밤하늘 → 화면이 아래로 내려가 달빛 호수 → 고양이가 낚시 → 입질 → 당기기
   → 물속에서 등급 빛(N 없음 · R 파랑 · SR 보라 · SSR 황금 + 고양이 깜짝) → 카드팩을 낚음
   → 카드팩을 눌러 열기 → 카드를 탭하거나 옆으로 넘겨 하나씩 확인 → 결과 요약(ResultsModal)
   빛 색은 결과 중 가장 높은 등급 기준. 고양이는 항상 같은 고양이(대표 동물과 무관).

   그림 (원본: C:/my-project-assets/dailumi/animation/fishing/)
   - bg_lake.webp: 1080×1920 배경. 화면 가운데 정사각형 창으로 위(달)에서 아래(호수)로 훑어 내려감
   - cat_{fishing,pull,surprised,happy}.webp: 네 장 모두 같은 영역(20,77,1210×1166)으로 잘라 높이 360으로 줄인 것
     → 포즈를 바꿔도 위치가 맞음. 그림을 바꾸면 ROD_TIP(낚싯대 끝, 그림 안의 % 위치)도 다시 재야 함.
   좌표는 모두 배경 그림의 픽셀(1080×1920) 기준. 낚싯줄 SVG도 같은 단위.
--------------------------------------------------------------------------- */
const RANK: Record<Rarity, number> = { N: 0, R: 1, SR: 2, SSR: 3 }
export const topRarity = (items: DrawResult[]): Rarity =>
  items.reduce<Rarity>((top, r) => (RANK[r.rarity] > RANK[top] ? r.rarity : top), 'N')

const LIGHT: Record<Rarity, string | null> = { N: null, R: '#7fb4ff', SR: '#c39bff', SSR: '#ffd66b' }

type Phase = 'sky' | 'pan' | 'wait' | 'bite' | 'pull' | 'surprise' | 'catch' | 'pack' | 'open' | 'cards'
const PULL_MS: Record<Rarity, number> = { N: 1300, R: 1600, SR: 2000, SSR: 1500 }
const NEXT: Partial<Record<Phase, (top: Rarity) => [Phase, number]>> = {
  sky: () => ['pan', 1000],
  pan: () => ['wait', 2500],
  wait: () => ['bite', 1800],
  bite: () => ['pull', 450],
  pull: (top) => [top === 'SSR' ? 'surprise' : 'catch', PULL_MS[top]],
  surprise: () => ['catch', 1500],
  catch: () => ['pack', 1000],
  open: () => ['cards', 750],
}

/* 배경 그림 좌표 (px) */
const W = 1080
const H = 1920
const VIEW = 1080 // 정사각형 창 = 그림 폭
const PAN_TO = 840 // 다 내려갔을 때 창 위쪽이 보는 그림 y
const x = (v: number) => `${(v / W) * 100}%`
const y = (v: number) => `${(v / H) * 100}%`

const CAT = { left: 10, width: 454, height: 437, bottom: 1640 }
const CAT_TOP = CAT.bottom - CAT.height
/** 낚싯대 끝 — 고양이 그림 안 위치(%) */
const ROD_TIP = { fishing: [98.3, 9.8], pull: [98.4, 5.4], surprised: [96.4, 10.0] } as const
const tip = (pose: keyof typeof ROD_TIP) => ({
  x: CAT.left + (ROD_TIP[pose][0] / 100) * CAT.width,
  y: CAT_TOP + (ROD_TIP[pose][1] / 100) * CAT.height,
})
const FLOAT = { x: 820, y: 1420 }
const MOON = { x: 666, y: 392, r: 120 }

const POSES = ['fishing', 'pull', 'surprised', 'happy'] as const
const CAT_IMAGES = POSES.map((p) => `/animation/fishing/cat_${p}.webp`)
const BG = '/animation/fishing/bg_lake.webp'

/** 연출 그림 미리 받기 — 뽑기 탭에 들어오면 쉬는 시간에 받아 두어 첫 뽑기 때 창이 비어 보이지 않게 함 (한 번만) */
let preloaded = false
export function preloadFishingArt() {
  if (preloaded) return
  preloaded = true
  const load = () => [BG, ...CAT_IMAGES].forEach((src) => (new Image().src = src))
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 3000 })
  else setTimeout(load, 1000)
}

/** 배경 좌표 기준 사각형 → 위치 스타일 */
const box = (cx: number, cy: number, w: number, h: number): CSSProperties => ({
  left: x(cx - w / 2),
  top: y(cy - h / 2),
  width: x(w),
  height: y(h),
})

export function FishingDraw({ title, items, onDone }: { title: string; items: DrawResult[]; onDone: () => void }) {
  const top = topRarity(items)
  const [phase, setPhase] = useState<Phase>('sky')
  const { on: soundOn } = useSound()
  const [hint] = useState(soundHintPending)
  useEffect(() => {
    if (hint) markSoundHint()
  }, [hint])

  // 장면별 효과음 (소리가 꺼져 있으면 play 가 아무것도 안 함)
  useEffect(() => {
    if (phase === 'wait') {
      const a = setTimeout(() => play('nibble'), 650)
      const b = setTimeout(() => play('nibble'), 1150)
      return () => {
        clearTimeout(a)
        clearTimeout(b)
      }
    }
    if (phase === 'bite') play('splash')
    if (phase === 'pull') {
      if (top !== 'N') play(`light-${top}`)
      return startReel()
    }
    if (phase === 'surprise') {
      play('surprise')
      const t = setTimeout(() => play('fanfare'), 220)
      return () => clearTimeout(t)
    }
    if (phase === 'catch') play('catch')
    if (phase === 'open') play('tear')
  }, [phase, top])

  // 밤 호수 분위기 소리 — 카드를 볼 때까지
  const inCards = phase === 'cards'
  useEffect(() => (soundOn && !inCards ? startAmbience() : undefined), [soundOn, inCards])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onDone()
    preloadFishingArt()
  }, [onDone])

  useEffect(() => {
    const step = NEXT[phase]
    if (!step) return
    const [next, ms] = step(top)
    const t = setTimeout(() => setPhase(next), ms)
    return () => clearTimeout(t)
  }, [phase, top])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])

  const panned = phase !== 'sky'
  const pose =
    phase === 'pull'
      ? 'pull'
      : phase === 'surprise'
        ? 'surprised'
        : ['catch', 'pack', 'open', 'cards'].includes(phase)
          ? 'happy'
          : 'fishing'
  const lineOn = pose !== 'happy'
  const taut = phase === 'pull' || phase === 'surprise'
  const light = LIGHT[top]
  const lightOn = light && (phase === 'pull' || phase === 'surprise' || phase === 'catch')
  const t = pose === 'happy' ? tip('fishing') : tip(pose)
  const end = taut ? { x: FLOAT.x, y: FLOAT.y + 30 } : FLOAT
  const sag = taut ? 0 : 90

  return (
    <div
      className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-[#050816]/80 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} 연출`}
      style={{ '--light': light ?? 'transparent' } as CSSProperties}
    >
      {/* 정사각형 창 — 안의 그림(9:16)이 위에서 아래로 내려감 */}
      <div className="fish-frame relative aspect-square w-[min(90vw,420px,68vh)] overflow-hidden rounded-[1.75rem]">
        <div
          className={`fish-pan absolute inset-x-0 top-0 aspect-[9/16] ${taut ? 'fish-shake' : ''}`}
          style={{ transform: panned ? `translateY(-${(PAN_TO / H) * 100}%)` : undefined }}
        >
          <img src={BG} alt="" draggable={false} className="absolute inset-0 h-full w-full" />

          {/* 달무리가 은은하게 숨쉼 */}
          <span className="fish-moon-glow absolute rounded-full" style={box(MOON.x, MOON.y, MOON.r * 3, MOON.r * 3)} />

          {/* 등급 빛 — 찌 자리 물속에서 솟아오름 */}
          {lightOn && (
            <>
              <span className="fish-light-pool absolute rounded-[50%]" style={box(FLOAT.x, FLOAT.y, 360, 110)} />
              <span
                className={`fish-light-beam absolute ${top === 'SSR' ? 'fish-light-beam-strong' : ''}`}
                style={{
                  left: x(FLOAT.x - (RANK[top] >= 2 ? 100 : 70)),
                  width: x(RANK[top] >= 2 ? 200 : 140),
                  top: y(FLOAT.y - 900),
                  height: y(900),
                }}
              />
              {top === 'SSR' &&
                [...Array(10)].map((_, i) => (
                  <span
                    key={i}
                    className="fish-gold-spark absolute rounded-full bg-[#fff3b0]"
                    style={{ ...box(FLOAT.x - 110 + ((i * 47) % 220), FLOAT.y, 16, 16), animationDelay: `${(i % 5) * 0.18}s` }}
                  />
                ))}
            </>
          )}

          {/* 찌 · 물결 */}
          {lineOn && (
            <span
              className={`absolute ${phase === 'wait' ? 'fish-float-nibble' : phase === 'bite' || taut ? 'fish-float-plunge' : 'fish-float-bob'}`}
              style={box(FLOAT.x, FLOAT.y - 12, 26, 40)}
            >
              <span className="block h-1/2 rounded-t-full bg-[#ff6b6b]" />
              <span className="block h-1/2 rounded-b-full bg-white" />
            </span>
          )}
          {(phase === 'wait' || phase === 'pan') && (
            <span className="fish-ripple absolute rounded-[50%] border border-white/40" style={box(FLOAT.x, FLOAT.y + 8, 110, 30)} />
          )}
          {phase === 'bite' && (
            <>
              <span className="fish-splash absolute rounded-[50%] border-2 border-white/70" style={box(FLOAT.x, FLOAT.y + 6, 170, 50)} />
              {[...Array(6)].map((_, i) => (
                <span
                  key={i}
                  className="fish-drop absolute rounded-full bg-[#cfe6ff]"
                  style={{ ...box(FLOAT.x, FLOAT.y, 14, 14), '--dx': `${(i - 2.5) * 8}px` } as CSSProperties}
                />
              ))}
            </>
          )}

          {/* 고양이 + 낚싯줄 (함께 움직임) */}
          <div className={`absolute inset-0 ${phase === 'surprise' ? 'fish-hop' : ''}`}>
            {lineOn && (
              <svg
                className="absolute inset-0 h-full w-full overflow-visible"
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d={`M ${t.x} ${t.y} Q ${(t.x + end.x) / 2} ${Math.max(t.y, end.y) + sag} ${end.x} ${end.y}`}
                  fill="none"
                  stroke="rgba(255,255,255,0.7)"
                  strokeWidth={1.2}
                  vectorEffect="non-scaling-stroke"
                  className={taut ? 'fish-line-taut' : ''}
                />
              </svg>
            )}
            <img
              src={CAT_IMAGES[POSES.indexOf(pose)]}
              alt=""
              draggable={false}
              className="absolute"
              style={{ left: x(CAT.left), top: y(CAT_TOP), width: x(CAT.width), height: y(CAT.height) }}
            />
            {phase === 'surprise' && (
              <span
                className="fish-bang absolute text-[clamp(1.4rem,6vmin,2.2rem)] font-black text-[#ffd66b]"
                style={{ left: x(CAT.left + CAT.width * 0.42), top: y(CAT_TOP - 120) }}
              >
                !
              </span>
            )}
          </div>

          {/* 낚여 올라오는 카드팩 */}
          {phase === 'catch' && (
            <div
              className="fish-pack-fly absolute"
              style={
                {
                  '--fx': x(FLOAT.x),
                  '--fy': y(FLOAT.y),
                  '--mx': x(700),
                  '--my': y(1150),
                  '--tx': x(W / 2),
                  '--ty': y(PAN_TO + VIEW / 2 - 40),
                } as CSSProperties
              }
            >
              <CardPack rarity={top} small />
            </div>
          )}
        </div>

        {/* SSR: 황금빛 번쩍 */}
        {phase === 'surprise' && <div className="fish-gold-flash pointer-events-none absolute inset-0" />}

        {/* 창 안 위쪽: 소리 안내(왼쪽) · 건너뛰기(오른쪽) */}
        {hint && !soundOn && (
          <button
            type="button"
            className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#2b3560] shadow-pop hover:bg-white"
            onClick={() => setSound({ on: true })}
          >
            🔈 소리를 켜면 더 재밌어요 · 켜기
          </button>
        )}
        <button
          type="button"
          className="absolute top-3 right-3 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black/55"
          onClick={onDone}
        >
          건너뛰기 ›
        </button>
      </div>

      {/* 카드팩 열기 */}
      {(phase === 'pack' || phase === 'open') && (
        <div className="absolute inset-0 grid place-items-center bg-black/45" onClick={() => phase === 'pack' && setPhase('open')}>
          <div className="grid place-items-center gap-5">
            <button
              type="button"
              className={`cursor-pointer ${phase === 'open' ? 'fish-pack-open' : 'fish-pack-in'}`}
              aria-label="카드팩 열기"
            >
              <CardPack rarity={top} opening={phase === 'open'} />
            </button>
            <p className={`text-sm font-semibold text-white/90 ${phase === 'pack' ? 'fish-hint' : 'invisible'}`}>
              카드팩을 눌러 열어 보세요
            </p>
            <button
              type="button"
              className={`rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black/55 ${phase === 'pack' ? '' : 'invisible'}`}
              onClick={(e) => {
                e.stopPropagation()
                onDone()
              }}
            >
              결과 바로 보기 ›
            </button>
          </div>
          {phase === 'open' && <div className="fish-open-flash pointer-events-none absolute inset-0" />}
        </div>
      )}

      {phase === 'cards' && <CardViewer items={items} onDone={onDone} />}
    </div>
  )
}

/* ---------------------------------------------------------------------------
   카드팩 — 고양이(cat_happy)가 든 카드와 같은 민트색
--------------------------------------------------------------------------- */
function CardPack({ rarity, small = false, opening = false }: { rarity: Rarity; small?: boolean; opening?: boolean }) {
  return (
    <span
      className={`fish-pack relative block ${small ? 'h-[4.5rem] w-[3.2rem]' : 'h-[13.5rem] w-[9.75rem]'}`}
      style={{ '--glow': LIGHT[rarity] ?? 'rgba(255,255,255,0.35)' } as CSSProperties}
    >
      <span className={`fish-pack-top absolute inset-x-0 top-0 h-[14%] ${opening ? 'fish-pack-tear' : ''}`} />
      <span className="absolute inset-x-0 top-[14%] bottom-0 grid place-items-center">
        <span className="grid place-items-center gap-1 text-[#245c4b]">
          <span className={`fish-pack-moon block rounded-full ${small ? 'h-4 w-4' : 'h-16 w-16'}`} />
          {!small && <span className="text-lg font-black tracking-tight">Dailumi</span>}
          {!small && <span className="text-[11px] font-bold opacity-70">달빛 카드팩</span>}
        </span>
      </span>
    </span>
  )
}

/* ---------------------------------------------------------------------------
   카드 한 장씩 보기 — 탭하거나 옆으로 넘기면 다음, 마지막 다음은 결과 요약
--------------------------------------------------------------------------- */
function CardViewer({ items, onDone }: { items: DrawResult[]; onDone: () => void }) {
  const [index, setIndex] = useState(0)
  const [leaving, setLeaving] = useState<'left' | 'right' | null>(null)
  const [dragX, setDragX] = useState(0)
  const start = useRef<number | null>(null)
  const r = items[index]
  useEffect(() => play(r.rarity === 'N' ? 'card' : `card-${r.rarity}`), [index, r.rarity])

  const next = useCallback(
    (dir: 'left' | 'right') => {
      if (leaving) return
      setLeaving(dir)
      setTimeout(() => {
        setLeaving(null)
        setDragX(0)
        if (index + 1 >= items.length) onDone()
        else setIndex(index + 1)
      }, 230)
    },
    [leaving, index, items.length, onDone],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') next('right')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next])

  const down = (e: ReactPointerEvent) => {
    start.current = e.clientX
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: ReactPointerEvent) => start.current !== null && setDragX(e.clientX - start.current)
  const up = () => {
    if (start.current === null) return
    start.current = null
    if (Math.abs(dragX) < 10)
      next('right') // 탭
    else if (Math.abs(dragX) > 60)
      next(dragX > 0 ? 'right' : 'left') // 넘기기
    else setDragX(0)
  }

  const glow = LIGHT[r.rarity]
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/55">
      {glow && (
        <div
          className="fish-card-aura pointer-events-none absolute inset-0"
          style={{ '--light': glow } as CSSProperties}
          key={`a${index}`}
        />
      )}
      <div className="grid place-items-center gap-4">
        <p className="text-sm font-bold text-white/80 tabular-nums">
          {index + 1} / {items.length}
        </p>
        <div
          key={index}
          className={`fish-card relative flex h-[19rem] w-[13.5rem] cursor-pointer touch-none flex-col items-center justify-center gap-2 rounded-2xl border-[3px] bg-surface p-4 text-center shadow-pop fish-card-${r.rarity.toLowerCase()} ${
            leaving ? `fish-card-leave-${leaving}` : 'fish-card-in'
          }`}
          style={leaving ? undefined : { transform: dragX ? `translateX(${dragX}px) rotate(${dragX / 20}deg)` : undefined }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            start.current = null
            setDragX(0)
          }}
        >
          {r.rarity === 'SSR' && <span className="fish-card-shine pointer-events-none absolute inset-0 rounded-[inherit]" />}
          <span
            className={`absolute top-3 right-3 rounded-full px-2 py-0.5 text-[11px] font-bold ${r.duplicate ? 'bg-surface-sunken text-ink-subtle' : 'bg-brand text-on-brand'}`}
          >
            {r.duplicate ? '중복' : 'NEW'}
          </span>
          <span className="grid h-36 place-items-end">
            <ItemArt kind={r.kind as ItemKind} id={r.id} size={130} />
          </span>
          <span className="text-lg font-extrabold">{itemName(r.kind, r.id)}</span>
          <span className="flex items-center gap-1.5">
            <RarityBadge rarity={r.rarity} />
            <span className="text-xs text-ink-subtle">{r.kind === 'animal' ? '데일루미' : '액세서리'}</span>
          </span>
          {r.duplicate && <span className="text-sm font-semibold text-point-orange-ink">+{r.coins}코인</span>}
        </div>
        <p className="text-xs font-semibold text-white/70">
          {index + 1 < items.length ? '탭하거나 옆으로 넘겨서 다음 카드' : '탭해서 결과 모아 보기'}
        </p>
        {/* 카드 바로 아래 — 남은 카드 건너뛰기 */}
        <button
          type="button"
          className={`rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black/55 ${index + 1 < items.length ? '' : 'invisible'}`}
          onClick={onDone}
        >
          모두 보기 ›
        </button>
      </div>
    </div>
  )
}
