import { useState } from 'react'
import type { User } from '../lib/api'
import { UserIcon } from './Icons'

export const displayName = (user: User) => user.name || user.email.split('@')[0]

/** 보호소 주간 기부 1~3위 배지 (지난주 순위, 이번 주 내내) */
export function BadgeMedal({ rank, className = '' }: { rank: 1 | 2 | 3 | null | undefined; className?: string }) {
  if (!rank) return null
  return (
    <span
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={`지난주 보호소 기부 ${rank}위 배지`}
      title={`지난주 보호소 기부 ${rank}위`}
    >
      {['🥇', '🥈', '🥉'][rank - 1]}
    </span>
  )
}

/** 프로필 이미지 (없으면 기본 아이콘) — 향후 캐릭터/꾸미기 아바타로 교체하기 쉬운 단일 컴포넌트 */
export function Avatar({ user, size = 36 }: { user: User; size?: number }) {
  const [broken, setBroken] = useState(false)
  if (user.picture && !broken)
    return (
      <img
        src={user.picture}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover ring-2 ring-surface"
        style={{ width: size, height: size }}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    )
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-brand-soft text-brand"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <UserIcon />
    </span>
  )
}
