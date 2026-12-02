import { useCallback, useEffect, useRef } from 'react'

/** 바텀시트로 보이는 화면 크기 (Tailwind sm 미만) */
export const SHEET_QUERY = '(max-width: 639px)'

const CLOSE_MS = 220
const SNAP_MS = 200
/** 이만큼(px) 또는 시트 높이의 1/4 이상 끌어내리면 닫힘 */
const CLOSE_DISTANCE = 120
/** 손을 뗄 때 아래로 이 속도(px/ms) 이상이면 거리가 짧아도 닫힘 */
const CLOSE_VELOCITY = 0.6

/** 배경(bg-scrim/35)의 진하기 — 배경 div가 시트를 감싸고 있어서 opacity 대신 배경색만 옅게 */
const SCRIM_ALPHA = 35
const scrim = (ratio: number) => `color-mix(in oklab, var(--color-scrim) ${SCRIM_ALPHA * ratio}%, transparent)`

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** target부터 sheet까지 올라가며, 위로 더 스크롤할 수 있는 요소가 있는지 (있으면 끌어내리기 대신 스크롤) */
function canScrollUp(target: EventTarget | null, sheet: HTMLElement) {
  for (let el = target as HTMLElement | null; el; el = el.parentElement) {
    if (el.scrollTop > 0) {
      const overflow = getComputedStyle(el).overflowY
      if (overflow === 'auto' || overflow === 'scroll') return true
    }
    if (el === sheet) break
  }
  return false
}

/**
 * 모바일 바텀시트 — 아무 곳이나 잡고 아래로 끌어내리면 닫힘 + 닫힐 때 아래로 내려가는 연출
 * - 터치는 시트 어디서나, 마우스(좁힌 PC 창)는 입력칸 · 버튼 · 링크를 뺀 곳에서 끌 수 있음
 * - 시트 안의 스크롤 영역이 맨 위가 아니면 먼저 스크롤하고, 맨 위에서 더 당기면 그때부터 시트가 끌려 내려옴
 * - 가로로 움직이는 손짓(가로 스크롤 등)은 건드리지 않음
 * - 덜 끌어내리고 놓으면 제자리로 돌아감
 * - close(): X 버튼 · 바깥 누르기 · Esc에서 부르면 내려가는 연출 뒤에 onClose (PC 크기에서는 바로 닫힘)
 * sheetRef는 시트 본체, backdropRef는 뒤의 어두운 배경에 붙입니다.
 */
export function useBottomSheet(onClose: () => void, query = SHEET_QUERY) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const isSheet = useCallback(() => window.matchMedia(query).matches, [query])

  /** 지금 위치에서 화면 아래로 내려보낸 뒤 닫기 */
  const close = useCallback(() => {
    if (closing.current) return
    const sheet = sheetRef.current
    if (!sheet || !isSheet() || reducedMotion()) {
      onCloseRef.current()
      return
    }
    closing.current = true
    sheet.style.animation = 'none' // 들어오는 연출이 아직 진행 중이어도 바로 내려가게
    sheet.style.transition = `transform ${CLOSE_MS}ms cubic-bezier(0.4, 0, 1, 1)`
    sheet.style.transform = 'translateY(100%)'
    const backdrop = backdropRef.current
    if (backdrop) {
      backdrop.style.transition = `background-color ${CLOSE_MS}ms ease-in`
      backdrop.style.backgroundColor = scrim(0)
    }
    window.setTimeout(() => onCloseRef.current(), CLOSE_MS)
  }, [isSheet])

  useEffect(() => {
    const sheet = sheetRef.current
    if (!sheet) return

    let state: 'idle' | 'pending' | 'drag' | 'ignore' = 'idle'
    let startX = 0
    let startY = 0
    let dragFrom = 0
    let offset = 0
    let target: EventTarget | null = null
    let lastY = 0
    let lastT = 0
    let velocity = 0

    const setOffset = (y: number) => {
      offset = y
      sheet.style.transform = `translateY(${y}px)`
      const backdrop = backdropRef.current
      if (backdrop) backdrop.style.backgroundColor = scrim(Math.max(0, 1 - y / Math.max(1, sheet.offsetHeight)))
    }

    /** 손가락 · 마우스 공통: 누르기 시작 */
    const begin = (x: number, y: number, t: EventTarget | null) => {
      state = 'pending'
      startX = x
      startY = y
      target = t
      velocity = 0
    }

    /** 움직임 — 끌기를 시작했거나 끄는 중이면 true (그때는 호출한 쪽이 기본 동작을 막음) */
    const move = (x: number, y: number, time: number) => {
      if (state === 'idle' || state === 'ignore') return false
      if (state === 'pending') {
        const dx = x - startX
        const dy = y - startY
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return false
        // 가로 손짓 · 위로 미는 손짓 · 스크롤할 내용이 남은 곳은 원래대로
        if (Math.abs(dx) > Math.abs(dy) || dy < 0 || canScrollUp(target, sheet)) {
          state = 'ignore'
          return false
        }
        state = 'drag'
        dragFrom = y
        lastY = y
        lastT = time
        sheet.style.animation = 'none'
        sheet.style.transition = 'none'
        const backdrop = backdropRef.current
        if (backdrop) backdrop.style.transition = 'none'
      }
      const dt = time - lastT
      if (dt > 0) velocity = (y - lastY) / dt
      lastY = y
      lastT = time
      setOffset(Math.max(0, y - dragFrom))
      return true
    }

    /** 손을 뗌 — 끌던 중이었으면 true */
    const end = () => {
      const wasDrag = state === 'drag'
      state = 'idle'
      if (!wasDrag) return false
      if (offset > Math.min(CLOSE_DISTANCE, sheet.offsetHeight / 4) || velocity > CLOSE_VELOCITY) {
        close()
        return true
      }
      // 제자리로
      sheet.style.transition = `transform ${SNAP_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)`
      const backdrop = backdropRef.current
      if (backdrop) backdrop.style.transition = `background-color ${SNAP_MS}ms ease-out`
      setOffset(0)
      return true
    }

    const usable = () => !closing.current && isSheet()

    // 터치: 시트 아무 곳이나
    const onTouchStart = (e: TouchEvent) => {
      if (!usable() || e.touches.length !== 1) {
        state = 'ignore'
        return
      }
      begin(e.touches[0].clientX, e.touches[0].clientY, e.target)
    }
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0]
      if (move(t.clientX, t.clientY, e.timeStamp)) e.preventDefault() // 끄는 동안 뒤 화면 · 시트 내용이 스크롤되지 않게
    }
    const onTouchEnd = () => {
      end()
    }

    // 마우스(좁은 PC 창): 입력칸 · 버튼 · 링크 위에서는 원래대로 (글자 선택 · 클릭 유지)
    const onMouseMove = (e: PointerEvent) => {
      if (move(e.clientX, e.clientY, e.timeStamp)) {
        e.preventDefault()
        window.getSelection()?.removeAllRanges()
      }
    }
    const onMouseUp = () => {
      window.removeEventListener('pointermove', onMouseMove)
      window.removeEventListener('pointerup', onMouseUp)
      window.removeEventListener('pointercancel', onMouseUp)
      document.body.style.userSelect = ''
      end()
    }
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !usable()) return
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, button, a, label, [contenteditable="true"]')) return
      if (e.offsetX > el.clientWidth) return // 스크롤바를 잡은 경우
      begin(e.clientX, e.clientY, e.target)
      document.body.style.userSelect = 'none'
      window.addEventListener('pointermove', onMouseMove)
      window.addEventListener('pointerup', onMouseUp)
      window.addEventListener('pointercancel', onMouseUp)
    }

    sheet.addEventListener('touchstart', onTouchStart, { passive: true })
    sheet.addEventListener('touchmove', onTouchMove, { passive: false })
    sheet.addEventListener('touchend', onTouchEnd)
    sheet.addEventListener('touchcancel', onTouchEnd)
    sheet.addEventListener('pointerdown', onPointerDown)
    return () => {
      sheet.removeEventListener('touchstart', onTouchStart)
      sheet.removeEventListener('touchmove', onTouchMove)
      sheet.removeEventListener('touchend', onTouchEnd)
      sheet.removeEventListener('touchcancel', onTouchEnd)
      sheet.removeEventListener('pointerdown', onPointerDown)
      onMouseUp()
    }
  }, [close, isSheet])

  return { sheetRef, backdropRef, close }
}
