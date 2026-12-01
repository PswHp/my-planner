import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { PixelArt } from '../components/Pixel'
import { COIN } from '../components/rewardSprites'
import { type Balance, type DrawResult, type Me } from '../lib/api'
import { diamondsFor } from '../lib/shop'
import { balancePatch, DiamondIcon, type Patch } from './shop/shared'
import { DailyBoxButton } from './shop/DailyBox'
import { GachaPanel } from './shop/Gacha'
import { FishingDraw } from './shop/FishingDraw'
import { ResultsModal } from './shop/Results'
import { ExchangePanel } from './shop/Exchange'
import { ChargePanel } from './shop/Charge'

/* ==========================================================================
   상점 — 코인 교환 · 코인 뽑기 · 다이아 충전
   탭은 주소(?tab=)로 기억 → 코인이 부족하면 교환 탭으로 (필요한 다이아를 미리 넣고 ?back=gacha) → 교환 후 뽑기로 돌아옴
   계산(확률 · 잔액 · 보유 판정)은 모두 서버가 하고, 여기서는 결과만 보여줍니다.
========================================================================== */
type Tab = 'exchange' | 'gacha' | 'charge'
const TABS: [Tab, string][] = [
  ['exchange', '코인 교환'],
  ['gacha', '코인 뽑기'],
  ['charge', '다이아 충전'],
]

type Results = { title: string; items: DrawResult[]; dupCoins: number }

export default function ShopPage({ user, onUserPatch }: { user: Me; onUserPatch: Patch }) {
  const [params, setParams] = useSearchParams()
  const tab = (TABS.some(([t]) => t === params.get('tab')) ? params.get('tab') : 'gacha') as Tab
  const go = (t: Tab, extra: Record<string, string> = {}) => setParams({ tab: t, ...extra }, { replace: true })
  const [shown, setShown] = useState<Results | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  // 코인 뽑기는 낚시 연출(FishingDraw)을 먼저 보여준 뒤 결과 요약으로
  const [fishing, setFishing] = useState<Results | null>(null)
  const finishFishing = useCallback(() => {
    setFishing((f) => {
      if (f) setShown(f)
      return null
    })
  }, [])

  const applyBalance = (b: Balance, newAnimals: string[] = []) =>
    onUserPatch({ ...balancePatch(b), animals: [...new Set([...user.animals, ...newAnimals])] })

  return (
    <div>
      <PageHeader title="상점" description="코인으로 상자를 열고, 데일루미와 액세서리를 모아요." />

      {/* 지갑 */}
      <section className="card mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 p-4" aria-label="보유 재화">
        <div className="flex items-center gap-2.5">
          <PixelArt sprite={COIN} scale={3} />
          <div>
            <p className="text-xs font-semibold text-ink-subtle">코인</p>
            <p className="text-lg font-extrabold tabular-nums">{user.coins.toLocaleString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <DiamondIcon size={24} />
          <div>
            <p className="text-xs font-semibold text-ink-subtle">다이아</p>
            <p className="text-lg font-extrabold tabular-nums">{user.diamonds.toLocaleString()}</p>
          </div>
        </div>
        <p className="text-xs text-ink-subtle sm:ml-auto">
          그중 보호소 기부 가능 코인 <b className="text-ink">{user.donatable.toLocaleString()}</b>
        </p>
        {user.dailyBoxes > 0 && (
          <DailyBoxButton
            count={user.dailyBoxes}
            onOpened={(r) => {
              applyBalance(r.balance)
              setShown({ title: '일일 접속 상자', items: [r.result], dupCoins: r.result.coins })
            }}
          />
        )}
      </section>

      <div className="segmented mb-4" role="tablist" aria-label="상점">
        {TABS.map(([t, label]) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => go(t)}>
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <p className="mb-4 rounded-control bg-brand-soft px-4 py-3 text-sm font-medium text-brand-ink" role="status">
          {notice}
        </p>
      )}

      {tab === 'exchange' && (
        <ExchangePanel
          user={user}
          prefill={Number(params.get('need')) || 0}
          shortfall={Number(params.get('short')) || 0}
          back={params.get('back') === 'gacha'}
          onExchanged={(coins, b) => {
            applyBalance(b)
            if (params.get('back') === 'gacha') {
              setNotice(`${coins.toLocaleString()}코인으로 교환했어요. 이제 뽑을 수 있어요!`)
              go('gacha')
            } else setNotice(`${coins.toLocaleString()}코인으로 교환했어요.`)
          }}
          onCharge={() => go('charge')}
        />
      )}
      {tab === 'gacha' && (
        <GachaPanel
          user={user}
          onResult={(title, out, newAnimals, withFishing) => {
            setNotice(null)
            applyBalance(out.balance, newAnimals)
            const result = { title, items: out.results, dupCoins: out.dupCoins }
            if (withFishing) setFishing(result)
            else setShown(result)
          }}
          onShortfall={(short) => go('exchange', { need: String(diamondsFor(short)), short: String(short), back: 'gacha' })}
        />
      )}
      {tab === 'charge' && <ChargePanel onDiamonds={(d) => onUserPatch({ diamonds: d })} />}

      {fishing && <FishingDraw title={fishing.title} items={fishing.items} onDone={finishFishing} />}
      {shown && <ResultsModal {...shown} onClose={() => setShown(null)} />}
    </div>
  )
}
