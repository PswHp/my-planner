import { useSyncExternalStore } from 'react'

/**
 * 효과음 — 파일 없이 Web Audio로 합성하는 8비트 소리 (픽셀 아트와 어울리게)
 * - 설정: localStorage('dailumi:sound') = { on, volume }. 기본은 꺼짐(플래너라 조용한 곳에서 여는 일이 많음)
 * - 브라우저는 사용자 동작 전에는 소리를 막지만, 소리는 모두 버튼을 누른 뒤에 나므로 문제없음
 * - 메뉴(사이드바 아래 · 모바일 전체 메뉴)의 SoundControl 로 켜고 끄고 볼륨 조절
 */
export type SoundSettings = { on: boolean; volume: number }
const KEY = 'dailumi:sound'
const HINT_KEY = 'dailumi:sound-hint'
const DEFAULT: SoundSettings = { on: false, volume: 0.6 }
/** 전체 음량 배율 — 볼륨 막대 최대에서의 크기 */
const GAIN = 2.2

function read(): { settings: SoundSettings; saved: boolean } {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (v && typeof v.on === 'boolean' && typeof v.volume === 'number')
      return { settings: { on: v.on, volume: clamp(v.volume) }, saved: true }
  } catch {
    /* 저장소 사용 불가 · 잘못된 값 */
  }
  return { settings: DEFAULT, saved: false }
}
const clamp = (v: number) => Math.min(1, Math.max(0, v))

let { settings, saved } = read()
const listeners = new Set<() => void>()

export function useSound(): SoundSettings {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => settings,
  )
}

export function setSound(patch: Partial<SoundSettings>) {
  const turnedOn = patch.on === true && !settings.on
  settings = { ...settings, ...patch, volume: clamp(patch.volume ?? settings.volume) }
  saved = true
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    /* 저장 못 해도 이번 방문에는 적용 */
  }
  if (master) master.gain.value = settings.volume * GAIN
  listeners.forEach((l) => l())
  if (turnedOn) play('toggle')
}

/** 뽑기 화면에서 "소리를 켜면 더 재밌어요" 안내를 띄울지 — 소리를 한 번도 설정하지 않았고, 아직 안 띄운 경우만 */
export function soundHintPending(): boolean {
  if (saved) return false
  try {
    return !localStorage.getItem(HINT_KEY)
  } catch {
    return false
  }
}
export function markSoundHint() {
  try {
    localStorage.setItem(HINT_KEY, '1')
  } catch {
    /* 저장소 사용 불가 */
  }
}

/* ---------------------------------------------------------------------------
   합성
--------------------------------------------------------------------------- */
let ctx: AudioContext | null = null
let master: GainNode | null = null

function audio(): AudioContext | null {
  if (!settings.on || settings.volume <= 0) return null
  try {
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      // 소리를 키우되 여러 소리가 겹쳐도 찢어지지 않게 압축기를 거침
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -10
      limiter.ratio.value = 12
      master.connect(limiter).connect(ctx.destination)
    }
    master!.gain.value = settings.volume * GAIN
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

type ToneOpts = { type?: OscillatorType; vol?: number; to?: number }
function tone(a: AudioContext, freq: number, at: number, dur: number, { type = 'square', vol = 0.18, to }: ToneOpts = {}) {
  const t = a.currentTime + at
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(master!)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

let noiseBuffer: AudioBuffer | null = null
type NoiseOpts = { vol?: number; filter?: BiquadFilterType; freq?: number; to?: number; loop?: boolean }
function noise(
  a: AudioContext,
  at: number,
  dur: number,
  { vol = 0.25, filter = 'bandpass', freq = 1000, to, loop = false }: NoiseOpts = {},
) {
  if (!noiseBuffer) {
    noiseBuffer = a.createBuffer(1, a.sampleRate, a.sampleRate)
    const d = noiseBuffer.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const t = a.currentTime + at
  const src = a.createBufferSource()
  src.buffer = noiseBuffer
  src.loop = loop || dur > 1
  const f = a.createBiquadFilter()
  f.type = filter
  f.frequency.setValueAtTime(freq, t)
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur)
  const g = a.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02)
  if (!loop) g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(master!)
  src.start(t)
  if (!loop) src.stop(t + dur + 0.05)
  return { src, gain: g }
}

/** 음 이름 → 주파수 (C5 = 523.25) */
const N: Record<string, number> = {
  G4: 392,
  C5: 523.25,
  E5: 659.25,
  G5: 783.99,
  B5: 987.77,
  C6: 1046.5,
  D6: 1174.66,
  E6: 1318.51,
  G6: 1567.98,
  C7: 2093,
}
const arp = (a: AudioContext, notes: string[], step: number, dur: number, opts?: ToneOpts, at = 0) =>
  notes.forEach((n, i) => tone(a, N[n], at + i * step, dur, opts))

export type Sfx =
  | 'toggle'
  | 'nibble'
  | 'splash'
  | 'light-R'
  | 'light-SR'
  | 'light-SSR'
  | 'fanfare'
  | 'surprise'
  | 'catch'
  | 'tear'
  | 'card'
  | 'card-R'
  | 'card-SR'
  | 'card-SSR'
  | 'reward'

export function play(name: Sfx) {
  const a = audio()
  if (!a) return
  switch (name) {
    case 'toggle':
      arp(a, ['C6', 'G6'], 0.07, 0.08, { vol: 0.12 })
      break
    case 'nibble': // 찌가 톡
      tone(a, 880, 0, 0.05, { vol: 0.1, type: 'triangle' })
      tone(a, 660, 0.05, 0.06, { vol: 0.08, type: 'triangle' })
      break
    case 'splash': // 풍덩
      noise(a, 0, 0.45, { vol: 0.35, freq: 1600, to: 300 })
      tone(a, 220, 0, 0.15, { type: 'sine', vol: 0.2, to: 90 })
      break
    case 'light-R':
      arp(a, ['C5', 'E5', 'G5', 'C6'], 0.08, 0.14, { vol: 0.12 })
      break
    case 'light-SR':
      arp(a, ['C5', 'E5', 'G5', 'B5', 'D6'], 0.08, 0.16, { vol: 0.12 })
      arp(a, ['G6', 'C7', 'G6', 'C7'], 0.06, 0.05, { type: 'triangle', vol: 0.06 }, 0.45)
      break
    case 'light-SSR': // 무언가 대단한 게 올라오는 중 (상승음)
      tone(a, 200, 0, 1.2, { type: 'triangle', vol: 0.12, to: 800 })
      noise(a, 0, 1.2, { vol: 0.08, filter: 'highpass', freq: 2000, to: 6000 })
      break
    case 'fanfare': // SSR 팡파르
      arp(a, ['G4', 'C5', 'E5', 'G5'], 0.09, 0.12, { vol: 0.14 })
      for (const n of ['C5', 'E5', 'G5', 'C6']) tone(a, N[n], 0.38, 0.7, { vol: 0.08 })
      for (let i = 0; i < 6; i++) tone(a, 1800 + Math.random() * 1600, 0.5 + i * 0.07, 0.05, { type: 'triangle', vol: 0.06 })
      break
    case 'surprise': // 깜짝! (뿅)
      tone(a, 300, 0, 0.2, { type: 'triangle', vol: 0.2, to: 1000 })
      tone(a, N.E6, 0.2, 0.12, { vol: 0.1 })
      break
    case 'catch': // 휙 + 퐁
      noise(a, 0, 0.4, { vol: 0.18, filter: 'highpass', freq: 600, to: 4000 })
      tone(a, 660, 0.32, 0.12, { vol: 0.15, to: 1320 })
      break
    case 'tear': // 카드팩 찢기
      noise(a, 0, 0.28, { vol: 0.3, filter: 'highpass', freq: 2500 })
      noise(a, 0.12, 0.2, { vol: 0.2, filter: 'highpass', freq: 3500 })
      arp(a, ['C6', 'E6', 'G6'], 0.05, 0.1, { type: 'triangle', vol: 0.08 }, 0.3)
      break
    case 'card':
      tone(a, 900, 0, 0.04, { type: 'triangle', vol: 0.1 })
      tone(a, 1350, 0.04, 0.05, { type: 'triangle', vol: 0.08 })
      break
    case 'card-R':
      arp(a, ['E6', 'G6'], 0.06, 0.08, { vol: 0.08 })
      break
    case 'card-SR':
      arp(a, ['C6', 'E6', 'G6'], 0.06, 0.1, { vol: 0.09 })
      break
    case 'card-SSR':
      arp(a, ['C6', 'E6', 'G6', 'C7'], 0.06, 0.12, { vol: 0.1 })
      for (let i = 0; i < 4; i++) tone(a, 2200 + Math.random() * 1400, 0.25 + i * 0.06, 0.05, { type: 'triangle', vol: 0.05 })
      break
    case 'reward': // 코인 '띠링'
      tone(a, N.B5, 0, 0.08, { vol: 0.12 })
      tone(a, N.E6, 0.08, 0.35, { vol: 0.12 })
      break
  }
}

/** 릴 감는 '드르륵' — 멈출 때 돌려받은 함수 호출 */
export function startReel(): () => void {
  if (!audio()) return () => {}
  const id = window.setInterval(() => {
    const a = audio()
    if (a) tone(a, 1500 + Math.random() * 300, 0, 0.018, { vol: 0.04 })
  }, 75)
  return () => window.clearInterval(id)
}

/** 밤 호수 분위기 — 잔잔한 물소리 + 풀벌레. 멈출 때 돌려받은 함수 호출 */
export function startAmbience(): () => void {
  const a = audio()
  if (!a) return () => {}
  const water = noise(a, 0, 2, { vol: 0.03, filter: 'lowpass', freq: 500, loop: true })
  const id = window.setInterval(() => {
    const c = audio()
    if (!c) return
    for (let i = 0; i < 3; i++) tone(c, 4200, i * 0.05, 0.025, { type: 'sine', vol: 0.02 })
  }, 1100)
  return () => {
    window.clearInterval(id)
    try {
      water.gain.gain.setTargetAtTime(0.0001, a.currentTime, 0.15)
      water.src.stop(a.currentTime + 0.6)
    } catch {
      /* 이미 멈춤 */
    }
  }
}
