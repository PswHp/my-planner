import { type ReactNode } from 'react'
import { type Task } from '../lib/api'
import { PRIORITY } from '../lib/tasks'

/* 할 일 한 줄 — 대시보드 '오늘의 할 일'과 일정 관리 화면의 할 일 목록이 함께 씀 */

/**
 * 완료 체크박스 — 둥근 네모 칸, 누르면 브랜드색으로 차오르고 체크 표시가 그려짐
 * 눌리는 범위는 칸보다 넉넉하게(-m-1.5 p-1.5) 잡아 손가락으로도 쉽게 누를 수 있게 함
 */
function CheckBox({ checked, title, onToggle }: { checked: boolean; title: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={`${title} 완료`}
      onClick={onToggle}
      // 목록을 끌어서 스크롤하는 동작과 섞이지 않도록
      onPointerDown={(e) => e.stopPropagation()}
      className="group -m-1.5 shrink-0 cursor-pointer rounded-lg p-1.5 focus-visible:outline-2 focus-visible:outline-brand"
    >
      <span
        className={`grid h-5 w-5 place-items-center rounded-md border-2 transition duration-200 group-active:scale-90 motion-reduce:transition-none ${
          checked
            ? 'border-brand bg-brand text-on-brand'
            : 'border-line-strong bg-surface group-hover:border-brand group-hover:bg-brand-soft'
        }`}
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <path
            d="M3.5 8.5l3 3 6-6.5"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="16"
            strokeDashoffset={checked ? 0 : 16}
            className="transition-[stroke-dashoffset] delay-75 duration-200 motion-reduce:transition-none"
          />
        </svg>
      </span>
    </button>
  )
}

/** 완료된 할 일 오른쪽 표시 */
export const DoneBadge = () => (
  <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-ink">완료</span>
)

/** 우선순위 — 왼쪽 색 띠 (높음 빨강 · 보통 밝은 주황 · 낮음 회색) */
const PRIORITY_STRIPE: Record<number, string> = {
  1: 'bg-line-strong',
  2: 'bg-point-orange',
  3: 'bg-danger',
}

/** 우선순위 표시 — 높음은 꽉 찬 빨강, 보통은 연한 주황, 낮음은 회색 (한눈에 구분되게) */
const PRIORITY_CHIP: Record<number, string> = {
  1: 'bg-surface-muted text-ink-muted',
  2: 'bg-point-orange-soft text-point-orange-ink',
  3: 'bg-danger text-on-danger',
}

/**
 * 할 일 한 줄 — 체크박스 · 제목(누르면 수정 창) · 메모 한 줄 · 오른쪽 표시
 * 우선순위가 있으면 왼쪽 색 띠 + 제목 앞 작은 표시, 높음은 제목을 굵게
 */
export function TaskRow({
  task: t,
  frame,
  badge = null,
  onToggle,
  onOpen,
}: {
  task: Task
  /** 미완료일 때 테두리 · 배경 */
  frame: string
  /** 오른쪽 표시 (마감 · 완료 등) */
  badge?: ReactNode
  onToggle: (t: Task) => void
  onOpen: (t: Task) => void
}) {
  const stripe = !t.done && PRIORITY_STRIPE[t.priority]
  return (
    <li
      className={`relative flex min-h-10 items-center gap-2.5 overflow-hidden rounded-[10px] border px-3 py-2 text-sm ${t.done ? 'border-transparent' : frame}`}
    >
      {stripe && <span className={`absolute inset-y-0 left-0 w-1 ${stripe}`} aria-hidden="true" />}
      <CheckBox checked={!!t.done} title={t.title} onToggle={() => onToggle(t)} />
      <button
        type="button"
        onClick={() => onOpen(t)}
        className="-my-2 min-w-0 flex-1 cursor-pointer self-stretch py-2 text-left focus-visible:outline-2 focus-visible:outline-brand"
        title="눌러서 수정"
      >
        <span
          className={`line-clamp-2 leading-snug transition-colors ${t.done ? 'text-ink-subtle line-through decoration-2' : t.priority === 3 ? 'font-semibold' : ''}`}
        >
          {!t.done && t.priority > 0 && (
            <span
              className={`mr-1.5 inline-block rounded-full px-1.5 align-[1px] text-[10px] leading-4 font-semibold ${PRIORITY_CHIP[t.priority]}`}
            >
              {PRIORITY[t.priority].label}
            </span>
          )}
          {t.title}
        </span>
        {/* 메모 — 제목 아래 작게 한 줄 (길면 말줄임, 전체는 수정 창에서) */}
        {t.notes && (
          <span className={`mt-0.5 block truncate text-xs ${t.done ? 'text-ink-subtle/70' : 'text-ink-muted'}`} title={t.notes}>
            {t.notes}
          </span>
        )}
      </button>
      {badge}
    </li>
  )
}
