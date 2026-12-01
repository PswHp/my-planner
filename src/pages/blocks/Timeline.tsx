import { CATEGORY_INFO, COLOR_HEX, type CalendarEvent, type TimeBlock } from '../../lib/api'
import { minToTime } from '../../lib/date'
import { SNAP, type DayEvent } from '../../lib/timeline'

/* 타임 블록 시간표의 그리기 조각들 — 상태와 드래그 처리는 TimeBlocksPage 에 있습니다. */

/** 한 시간의 높이 (px) */
export const HOUR_PX = 56
export const PX_PER_MIN = HOUR_PX / 60

/** 겹치는 항목을 나란히 놓을 때의 가로 위치 */
const laneStyle = (lane: number, lanes: number) => ({
  left: `calc(${(lane / lanes) * 100}% + 4px)`,
  width: `calc(${100 / lanes}% - 8px)`,
})

/** 시간표 위쪽의 종일 일정 띠 */
export function AllDayEvents({ events, onOpen }: { events: CalendarEvent[]; onOpen: (e: CalendarEvent) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-4 py-2">
      <span className="text-xs font-semibold text-ink-muted">종일 일정</span>
      {events.map((e) => (
        <button
          key={e.id}
          type="button"
          onClick={() => onOpen(e)}
          className="max-w-48 cursor-pointer truncate rounded-full border-2 border-dashed px-2.5 py-0.5 text-xs font-medium transition hover:brightness-95"
          style={{
            borderColor: COLOR_HEX[e.color],
            background: `color-mix(in oklab, ${COLOR_HEX[e.color]} 10%, var(--color-surface))`,
          }}
        >
          {e.title}
        </button>
      ))}
    </div>
  )
}

/** 왼쪽 시간 눈금 (01:00 ~ 23:00) */
export function HourLabels() {
  return (
    <div className="w-14 shrink-0 select-none">
      {Array.from({ length: 24 }, (_, h) => (
        <div key={h} className="relative text-right text-[11px] text-ink-subtle" style={{ height: HOUR_PX }}>
          <span className="absolute -top-2 right-2">{h === 0 ? '' : `${String(h).padStart(2, '0')}:00`}</span>
        </div>
      ))}
    </div>
  )
}

/** 일정 관리의 일정 (점선) — 누르면 일정 수정 */
export function EventItem({
  item,
  lane,
  lanes,
  onOpen,
}: {
  item: DayEvent
  lane: number
  lanes: number
  onOpen: (e: CalendarEvent) => void
}) {
  const { event: e, start_min, end_min } = item
  const color = COLOR_HEX[e.color]
  const h = (end_min - start_min) * PX_PER_MIN
  return (
    <button
      type="button"
      onClick={() => onOpen(e)}
      title="일정 — 누르면 일정을 수정해요"
      className="absolute cursor-pointer overflow-hidden rounded-lg border-2 border-dashed px-2 py-1 text-left text-xs transition duration-150 hover:brightness-[0.97]"
      style={{
        top: start_min * PX_PER_MIN + 1,
        height: h - 2,
        ...laneStyle(lane, lanes),
        borderColor: color,
        background: `color-mix(in oklab, ${color} 8%, var(--color-surface))`,
      }}
    >
      <div className="flex items-center gap-1 truncate font-semibold text-ink">
        <span className="shrink-0 rounded bg-surface-sunken px-1 text-[10px] font-bold text-ink-muted">일정</span>
        <span className="truncate">{e.title}</span>
      </div>
      {h > 30 && (
        <div className="truncate text-ink-muted">
          {minToTime(start_min)}–{minToTime(end_min)}
        </div>
      )}
    </button>
  )
}

/** 타임 블록 — 누르면 블록 수정 */
export function BlockItem({
  block: b,
  lane,
  lanes,
  onOpen,
}: {
  block: TimeBlock
  lane: number
  lanes: number
  onOpen: (b: TimeBlock) => void
}) {
  const color = COLOR_HEX[CATEGORY_INFO[b.category].color]
  const height = (b.end_min - b.start_min) * PX_PER_MIN
  return (
    <button
      onClick={() => onOpen(b)}
      className="absolute cursor-pointer overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs shadow-card transition duration-150 hover:shadow-raised hover:brightness-[0.98]"
      style={{
        top: b.start_min * PX_PER_MIN + 1,
        height: height - 2,
        ...laneStyle(lane, lanes),
        borderColor: color,
        background: `color-mix(in oklab, ${color} 14%, var(--color-surface))`,
      }}
    >
      <div className="truncate font-semibold text-ink">{b.title}</div>
      {height > 30 && (
        <div className="truncate text-ink-muted">
          {minToTime(b.start_min)}–{minToTime(b.end_min)} · {CATEGORY_INFO[b.category].label}
          {b.series_id && ' · ↻ 반복'}
        </div>
      )}
    </button>
  )
}

/** 드래그 중인 새 블록 미리보기 */
export function DragPreview({ start, end }: { start: number; end: number }) {
  return (
    <div
      className="pointer-events-none absolute inset-x-1 rounded-lg border-2 border-dashed border-brand bg-brand-soft px-2 py-1 text-xs font-medium text-brand-ink"
      style={{ top: start * PX_PER_MIN, height: Math.max(end - start, SNAP) * PX_PER_MIN }}
    >
      {minToTime(start)}–{minToTime(Math.max(end, start + SNAP))}
    </div>
  )
}

/** 현재 시각 선 (오늘만) */
export function NowLine({ nowMin }: { nowMin: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: nowMin * PX_PER_MIN }}>
      <span className="-ml-1 h-2.5 w-2.5 rounded-full bg-danger" />
      <span className="h-0.5 flex-1 bg-danger" />
    </div>
  )
}
