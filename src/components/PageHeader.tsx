import type { ReactNode } from 'react'

/** 페이지 상단 제목 영역 */
export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold tracking-tight md:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

/** 페이지 코드를 받는 동안 본문 자리에 보이는 표시 (보통 순간적) */
export function PageLoading() {
  return <div className="grid min-h-[40vh] place-items-center text-sm text-ink-subtle">불러오는 중…</div>
}
