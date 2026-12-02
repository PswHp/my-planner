import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { api, type Balance, type WelcomeClaim } from '../lib/api'
import { play } from '../lib/sound'
import { HeroScene } from './Guide'
import { PixelArt } from './Pixel'
import { COIN } from './rewardSprites'

const WELCOME_COINS = 5000

/**
 * 첫 가입 환영 코인 — 사용법 안내가 끝난 뒤 한 번, 반가운 인사와 함께 5,000코인
 * 지급은 서버(POST /api/rewards/welcome)에서 계정당 한 번만 합니다. 받기 전에 닫으면 다음 방문 때 다시 보입니다.
 */
export function WelcomeBonus({
  animal,
  outfit,
  onDone,
  onLater,
}: {
  animal: string
  outfit?: string[]
  /** 받은 뒤 잔액 */
  onDone: (balance: Balance) => void
  /** 받지 않고 닫기 (오류 때) */
  onLater: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    primaryRef.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const claim = async () => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const r = await api.post<WelcomeClaim>('/rewards/welcome', {})
      if (r.granted) play('reward')
      onDone(r.balance)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-scrim/45 backdrop-blur-[3px] animate-fade-in" role="presentation">
      <div className="flex min-h-full items-center justify-center p-4">
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-title"
          aria-describedby="welcome-body"
          className="w-full max-w-[400px] animate-pop-in rounded-sheet bg-surface p-5 text-center shadow-pop"
        >
          <HeroScene animal={animal} outfit={outfit} />
          <h2 id="welcome-title" className="text-xl font-bold">
            처음 와 주셨네요, 반가워요!
          </h2>
          <p id="welcome-body" className="mt-1.5 text-sm leading-relaxed break-keep text-ink-muted">
            데일루미를 처음 이용해 주셔서 정말 고마워요. 만나서 반가운 마음을 담아 작은 선물을 준비했어요. 상점에서 새 친구와 예쁜
            액세서리를 만나 보세요!
          </p>

          <div className="mt-4 flex items-center justify-center gap-2 rounded-control bg-point-orange-soft px-4 py-3 text-point-orange-ink">
            <PixelArt sprite={COIN} scale={3} />
            <span className="text-lg font-extrabold">+{WELCOME_COINS.toLocaleString()}</span>
            <span className="text-sm font-semibold">코인</span>
          </div>

          {error && <p className="alert-error mt-3 text-left">{error}</p>}

          <div className="mt-4 flex gap-2">
            {error && (
              <button type="button" className="btn-secondary flex-1" onClick={onLater}>
                나중에 받기
              </button>
            )}
            <button ref={primaryRef} type="button" className="btn-primary flex-1" onClick={claim} disabled={busy}>
              {busy ? '받는 중…' : error ? '다시 받기' : '고마워요, 받을게요!'}
            </button>
          </div>
        </section>
      </div>
    </div>,
    document.body,
  )
}
