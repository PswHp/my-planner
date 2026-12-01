import { CATEGORIES, CATEGORY_INFO, COLOR_HEX, type Category } from '../lib/api'
import { formatDuration } from '../lib/date'
import { DateField, TimeField } from './DateTimePicker'
import { RepeatDaysPicker } from './RepeatFields'

/* EventModal 의 입력 조각들 — 상태는 모두 EventModal 이 갖고, 여기서는 그리기만 합니다. */

/** 반복 일정일 때 왼쪽 달력에서 시작일/종료일 중 무엇을 고를지 */
export function RepeatPickTarget({ value, onChange }: { value: 'start' | 'until'; onChange: (v: 'start' | 'until') => void }) {
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-xs font-semibold text-ink-muted">달력에서 고를 날짜</p>
      <div className="segmented" role="tablist" aria-label="달력에서 고를 날짜">
        <button type="button" role="tab" aria-selected={value === 'start'} onClick={() => onChange('start')}>
          시작일
        </button>
        <button type="button" role="tab" aria-selected={value === 'until'} onClick={() => onChange('until')}>
          종료일
        </button>
      </div>
    </div>
  )
}

interface RangeProps {
  allDay: boolean
  startDate: string
  startTime: string
  endTime: string
  /** 일정 길이(분) */
  duration: number
  /** 시작을 옮김 — 길이를 유지한 채 종료도 함께 이동 */
  onMoveStart: (date: string, time: string) => void
  onEndTime: (v: string) => void
}

/** 반복 일정: 반복 기간 · 요일 · 시간 */
export function RepeatRangeFields({
  allDay,
  startDate,
  startTime,
  endTime,
  duration,
  onMoveStart,
  onEndTime,
  until,
  onUntil,
  days,
  onDays,
}: RangeProps & { until: string; onUntil: (v: string) => void; days: Set<number>; onDays: (d: Set<number>) => void }) {
  return (
    <>
      {/* 반복 기간 */}
      <div>
        <p className="mb-1.5 text-xs font-semibold text-ink-muted">반복 기간</p>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <DateField label="반복 시작일" value={startDate} onChange={(v) => onMoveStart(v, startTime)} />
          </div>
          <span className="text-sm text-ink-subtle" aria-hidden="true">
            ~
          </span>
          <div className="min-w-0 flex-1">
            <DateField label="반복 종료일" value={until} min={startDate} onChange={onUntil} />
          </div>
        </div>
      </div>

      {/* 요일 */}
      <RepeatDaysPicker days={days} onChange={onDays} />

      {/* 시간 */}
      {!allDay && (
        <div>
          <p className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink-muted">
            시간
            {duration > 0 && <span className="font-medium text-ink-subtle">{formatDuration(duration)}</span>}
          </p>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <TimeField label="시작 시간" value={startTime} onChange={(v) => onMoveStart(startDate, v)} />
            </div>
            <span className="text-sm text-ink-subtle" aria-hidden="true">
              ~
            </span>
            <div className="min-w-0 flex-1">
              <TimeField label="종료 시간" value={endTime} onChange={onEndTime} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/** 단일 일정: 시작 · 종료 날짜/시간 */
export function SingleRangeFields({
  allDay,
  startDate,
  startTime,
  endTime,
  duration,
  onMoveStart,
  onEndTime,
  endDate,
  onEndDate,
}: RangeProps & { endDate: string; onEndDate: (v: string) => void }) {
  return (
    <>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-ink-muted">시작</p>
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <DateField label="시작 날짜" value={startDate} onChange={(v) => onMoveStart(v, startTime)} />
          </div>
          {!allDay && (
            <div className="w-[8.5rem] shrink-0">
              <TimeField label="시작 시간" value={startTime} onChange={(v) => onMoveStart(startDate, v)} />
            </div>
          )}
        </div>
      </div>
      <div>
        <p className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink-muted">
          종료
          {!allDay && duration > 0 && <span className="font-medium text-ink-subtle">{formatDuration(duration)}</span>}
        </p>
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <DateField label="종료 날짜" value={endDate} min={startDate} onChange={onEndDate} />
          </div>
          {!allDay && (
            <div className="w-[8.5rem] shrink-0">
              <TimeField label="종료 시간" value={endTime} onChange={onEndTime} />
            </div>
          )}
        </div>
      </div>
    </>
  )
}

/** 일정 길이 빠르게 정하기 (30분 ~ 3시간) */
export function DurationChips({ duration, onPick }: { duration: number; onPick: (min: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="일정 길이 빠르게 정하기">
      {[30, 60, 90, 120, 180].map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onPick(m)}
          aria-pressed={duration === m}
          className={`min-h-8 cursor-pointer rounded-full px-3 text-xs font-semibold transition active:scale-95 ${
            duration === m ? 'bg-brand text-on-brand' : 'bg-field text-ink-muted ring-1 ring-line hover:bg-brand-soft hover:text-brand-ink'
          }`}
        >
          {formatDuration(m)}
        </button>
      ))}
    </div>
  )
}

/** 함께 만들어지는 타임 블록의 카테고리 */
export function BlockCategoryPicker({ category, onPick }: { category: Category; onPick: (c: Category) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-ink-muted">타임 블록에도 함께 추가돼요 · 카테고리</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="타임 블록 카테고리">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => onPick(c)}
            className={`flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition ${
              category === c ? 'border-inverse bg-inverse text-on-inverse' : 'border-line bg-field hover:bg-surface-hover'
            }`}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: COLOR_HEX[CATEGORY_INFO[c].color] }} aria-hidden="true" />
            {CATEGORY_INFO[c].label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** 삭제 확인 다이얼로그용 휴지통 (22px) */
export const TrashGlyph = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </svg>
)
