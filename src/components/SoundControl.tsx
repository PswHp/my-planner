import { setSound, useSound } from '../lib/sound'

/** 스피커 아이콘 (소리 켜짐 / 꺼짐) */
function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
    </svg>
  )
}

function VolumeSlider({ className = '' }: { className?: string }) {
  const { on, volume } = useSound()
  return (
    <input
      type="range"
      min={0}
      max={100}
      step={5}
      value={Math.round(volume * 100)}
      disabled={!on}
      onChange={(e) => setSound({ volume: Number(e.target.value) / 100 })}
      aria-label="소리 크기"
      className={`h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--color-brand)] disabled:cursor-default disabled:opacity-40 ${className}`}
    />
  )
}

/**
 * 소리 조절 — 사이드바 아래(프로필 위). 좁은 사이드바(md)에서는 켜기/끄기 버튼만, 넓으면(lg) 볼륨 막대도
 */
export function SidebarSound() {
  const { on } = useSound()
  return (
    <div className="flex items-center justify-center gap-2 px-1 pb-2 lg:justify-start lg:px-2">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => setSound({ on: !on })}
        title={on ? '소리 끄기' : '소리 켜기'}
        className={`grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-control transition hover:bg-surface-hover ${on ? 'text-brand' : 'text-ink-subtle'}`}
      >
        <SpeakerIcon on={on} />
        <span className="sr-only">효과음</span>
      </button>
      <VolumeSlider className="hidden lg:block" />
    </div>
  )
}

/** 모바일 전체 메뉴의 소리 줄 — 스위치 + (켜져 있으면) 볼륨 막대 */
export function MenuSoundRow() {
  const { on } = useSound()
  return (
    <div className="mb-1 rounded-control">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => setSound({ on: !on })}
        className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-control px-3 text-sm font-medium text-ink transition hover:bg-surface-hover"
      >
        <span className="text-brand">
          <SpeakerIcon on={on} />
        </span>
        효과음
        <span
          className={`relative ml-auto h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${on ? 'bg-brand' : 'bg-surface-sunken ring-1 ring-line-strong'}`}
          aria-hidden="true"
        >
          <span
            className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-field shadow-raised transition-transform duration-200 ${on ? 'translate-x-5' : ''}`}
          />
        </span>
      </button>
      {on && (
        <div className="flex items-center gap-3 px-3 pb-2">
          <span className="w-8 text-xs text-ink-subtle">크기</span>
          <VolumeSlider />
        </div>
      )}
    </div>
  )
}
