import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { api, type Balance, type WelcomeClaim } from '../lib/api'
import { play } from '../lib/sound'
import { HeroScene } from './Guide'
import { PixelArt } from './Pixel'
import { COIN } from './rewardSprites'

const WELCOME_COINS = 5000

/**
 * 첫 가입 환영 코인 — 사용법 안내가 끝난 뒤 한 번, 반가운 인사와 함께 5,000코인
 * 지급은 서버(POST /api/rewards/welcome)에서 계정당 한 번만 합니다. 받기 전에 닫으면 다음 방문 때 다시 보입니다.
 * 바깥 클릭 · Esc로는 닫히지 않고, 버튼(확인 / 상점 바로가기)으로만 닫힙니다. 두 버튼 모두 코인을 받습니다.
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
  const [busy, setBusy] = useState<'ok' | 'shop' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    primaryRef.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const claim = async (to: 'ok' | 'shop') => {
    if (busy) return
    setBusy(to)
    setError(null)
    try {
      const r = await api.post<WelcomeClaim>('/rewards/welcome', {})
      if (r.granted) play('reward')
      onDone(r.balance)
      if (to === 'shop') navigate('/shop')
    } catch (e) {
      setError((e as Error).message)
      setBusy(null)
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
            {error ? (
              <>
                <button type="button" className="btn-secondary flex-1" onClick={onLater}>
                  나중에 받기
                </button>
                <button type="button" className="btn-primary flex-1" onClick={() => claim('ok')} disabled={busy !== null}>
                  {busy ? '받는 중…' : '다시 받기'}
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn-secondary min-h-12 flex-1" onClick={() => claim('ok')} disabled={busy !== null}>
                  {busy === 'ok' ? '받는 중…' : '확인'}
                </button>
                {/* 더 크게 · 파란 배경 (테마와 상관없이 같은 파랑, 흰 글자 대비 5:1 이상) */}
                <button
                  ref={primaryRef}
                  type="button"
                  className="btn-primary min-h-12 flex-[2] bg-[#3a6ea5] text-base font-bold text-white hover:bg-[#305d8c]"
                  onClick={() => claim('shop')}
                  disabled={busy !== null}
                >
                  {busy === 'shop' ? '받는 중…' : '상점 바로가기'}
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    </div>,
    document.body,
  )
}
