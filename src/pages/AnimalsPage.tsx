import { DecoratePanel, RarityBadge } from '../components/Decorate'
import { PageHeader } from '../components/PageHeader'
import { AnimalArt, CLOUD, FLOWER, FLOWER_PINK, GRASS, PixelArt, PixelStrip, TREE } from '../components/Pixel'
import { findAnimal } from '../lib/animals'
import type { Me } from '../lib/api'

/**
 * 나의 동물 — 지금 함께하는 동물 + 꾸미기(동물 / 액세서리 / 배경)
 * 대시보드의 '꾸미기' 창과 같은 화면(DecoratePanel)을 씁니다.
 */
export default function AnimalsPage({ user, onUserPatch }: { user: Me; onUserPatch: (patch: Partial<Me>) => void }) {
  const current = findAnimal(user.animal)

  return (
    <div>
      <PageHeader title="나의 데일루미" description="데일루미를 고르고 꾸며요. 언제든 바꿀 수 있어요." />

      {/* 지금 함께하는 동물 */}
      <section className="card mb-5 flex flex-col overflow-hidden p-0 sm:flex-row" aria-label="지금 함께하는 데일루미">
        <div className="relative h-48 bg-gradient-to-b from-sky to-sky-end sm:h-56 sm:w-[46%] sm:shrink-0">
          <PixelArt sprite={CLOUD} scale={3} className="absolute top-5 left-[14%] opacity-90 dark:!opacity-25" />
          <PixelArt sprite={CLOUD} scale={2} className="absolute top-10 right-[12%] opacity-80 dark:!opacity-20" />
          <PixelArt sprite={TREE} scale={4} className="absolute bottom-[14px] -left-4" />
          <PixelArt sprite={FLOWER} scale={2} className="absolute bottom-[16px] left-[30%]" />
          <PixelArt sprite={FLOWER_PINK} scale={2} className="absolute right-[14%] bottom-[16px]" />
          <PixelStrip sprite={GRASS} scale={3} className="absolute inset-x-0 bottom-0" />
          <div className="absolute bottom-[10px] left-1/2 -translate-x-1/2">
            <AnimalArt
              key={current.id}
              animal={current.id}
              outfit={user.outfits[current.id]}
              height={128}
              className="animate-pop-in"
              label={current.name}
            />
          </div>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-2 p-5 sm:p-6">
          <p className="text-xs font-semibold text-ink-muted">지금 함께하는 데일루미</p>
          <p className="text-3xl font-extrabold tracking-tight text-brand">{current.name}</p>
          <div>
            <RarityBadge rarity={current.rarity} />
          </div>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">대시보드와 매일 접속 보상 화면에서 함께해요.</p>
        </div>
      </section>

      {/* 꾸미기 */}
      <section className="card p-4 sm:p-5" aria-label="꾸미기">
        <DecoratePanel
          animal={current.id}
          owned={user.animals}
          outfits={user.outfits}
          onAnimalChange={(animal) => onUserPatch({ animal })}
          onOutfitsChange={(outfits) => onUserPatch({ outfits })}
        />
      </section>
    </div>
  )
}
