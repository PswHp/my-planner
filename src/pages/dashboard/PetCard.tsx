import { useState, type ReactNode } from 'react'
import { HeartIcon, InfoIcon, PencilIcon, ShirtIcon } from '../../components/Icons'
import { AnimalArt, BUSH, CLOUD, FLOWER, FLOWER_PINK, GRASS, HEART, PixelArt, PixelStrip, TREE } from '../../components/Pixel'
import { type Me } from '../../lib/api'
import { findAnimal } from '../../lib/animals'
import { DecorateModal } from '../../components/Decorate'
import { PREVIEW_PET } from '../../lib/preview'

/* ---------------------------------------------------------------------------
   나의 동물 (디자인 미리보기 — 게임 로직 없음)
--------------------------------------------------------------------------- */
export function PetCard({
  user,
  onUserPatch,
  className = '',
}: {
  user: Me
  onUserPatch: (patch: Partial<Me>) => void
  className?: string
}) {
  const animal = user.animal
  const [decorating, setDecorating] = useState(false)
  const pet = PREVIEW_PET
  const pct = Math.round((pet.exp / pet.expMax) * 100)
  const soon = '준비 중이에요'
  // [아이콘, 이름, 누르면 (없으면 준비 중)]
  const actions: [ReactNode, string, (() => void)?][] = [
    [<ShirtIcon />, '꾸미기', () => setDecorating(true)],
    [<HeartIcon />, '교감하기'],
    [<InfoIcon />, '상세보기'],
  ]

  return (
    <section className={`card flex gap-3 p-3 sm:gap-4 ${className}`} aria-label="나의 데일루미 (미리보기)" data-tour="pet">
      {/* 장면 */}
      <div className="relative min-h-[210px] w-[42%] shrink-0 overflow-hidden rounded-[14px] bg-gradient-to-b from-sky to-sky-end sm:min-h-[236px] sm:w-[46%]">
        <PixelArt sprite={CLOUD} scale={3} className="dark:!opacity-25 absolute top-4 left-[18%] opacity-90" />
        <PixelArt sprite={CLOUD} scale={2} className="dark:!opacity-20 absolute top-9 right-[12%] opacity-80" />
        <PixelArt sprite={TREE} scale={4} className="absolute bottom-[14px] -left-5 h-auto w-16 sm:-left-4 sm:w-24" />
        <PixelArt sprite={TREE} scale={3} className="absolute right-[-12px] bottom-[14px] hidden h-auto w-[72px] sm:block" />
        <PixelArt sprite={BUSH} scale={3} className="absolute right-[22%] bottom-[14px]" />
        <PixelArt sprite={FLOWER} scale={2} className="absolute bottom-[16px] left-[30%]" />
        <PixelArt sprite={FLOWER_PINK} scale={2} className="absolute right-[10%] bottom-[16px]" />
        <PixelStrip sprite={GRASS} scale={3} className="absolute inset-x-0 bottom-0" />

        <div className="absolute bottom-[12px] left-1/2 -translate-x-[42%]">
          <div className="absolute -top-10 -left-5 animate-bob-slow rounded-[10px] border-2 border-[#4a3b36] bg-white px-1.5 py-1 sm:-left-7">
            <PixelArt sprite={HEART} scale={2.5} />
            <span className="absolute -bottom-[7px] left-3 h-2.5 w-2.5 rotate-45 border-r-2 border-b-2 border-[#4a3b36] bg-white" />
          </div>
          {/* 동물을 눌러도 바꾸기 창이 열림 */}
          <button
            type="button"
            onClick={() => setDecorating(true)}
            className="block cursor-pointer rounded-[12px] transition hover:-translate-y-0.5"
            aria-label={`${findAnimal(animal).name}, 꾸미기`}
          >
            <AnimalArt animal={animal} outfit={user.outfits[animal]} className="animate-bob [--h:92px] sm:[--h:115px]" />
          </button>
        </div>
      </div>

      {/* 정보 */}
      <div className="flex min-w-0 flex-1 flex-col py-1 pr-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <h2 className="text-[15px] font-bold">나의 데일루미</h2>
          <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning">미리보기</span>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-2xl font-extrabold tracking-tight text-brand">
          {pet.name}
          <span className="text-ink-subtle" title={soon}>
            <PencilIcon />
          </span>
        </p>
        <span className="chip mt-1.5 self-start">Lv. {pet.level}</span>

        <div className="mt-4">
          <div
            className="progress"
            role="progressbar"
            aria-valuenow={pet.exp}
            aria-valuemin={0}
            aria-valuemax={pet.expMax}
            aria-label="경험치"
          >
            <span style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-ink-muted">
            <b className="font-semibold text-brand-ink">EXP</b> {pet.exp} / {pet.expMax}
          </p>
        </div>

        <div className="mt-auto grid grid-cols-3 gap-1.5 pt-4 sm:gap-2">
          {actions.map(([icon, label, onClick]) => (
            <button
              key={label}
              type="button"
              disabled={!onClick}
              title={onClick ? undefined : soon}
              onClick={onClick}
              className={`flex flex-col items-center gap-1 rounded-[12px] border py-2.5 text-[11px] font-medium sm:text-xs ${
                onClick
                  ? 'cursor-pointer border-brand-light bg-brand-soft font-semibold text-brand-ink transition hover:-translate-y-0.5 hover:shadow-card'
                  : 'cursor-not-allowed border-line bg-field text-ink-muted'
              }`}
            >
              <span className="text-brand-accent">{icon}</span>
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-snug text-ink-subtle">
          꾸미기에서 데일루미를 바꿀 수 있어요. 이름 · 레벨 · 경험치는 아직 예시예요.
        </p>
      </div>
      {decorating && (
        <DecorateModal
          animal={animal}
          owned={user.animals}
          outfits={user.outfits}
          onAnimalChange={(a) => onUserPatch({ animal: a })}
          onOutfitsChange={(outfits) => onUserPatch({ outfits })}
          onClose={() => setDecorating(false)}
        />
      )}
    </section>
  )
}
