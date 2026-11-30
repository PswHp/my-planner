import { type ReactNode } from 'react'

export function Empty({ sprite, text }: { sprite: ReactNode; text: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center text-sm text-ink-subtle">
      {sprite}
      {text}
    </div>
  )
}
