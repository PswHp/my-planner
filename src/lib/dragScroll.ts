import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * 마우스로 끌어서 세로 스크롤 (터치는 브라우저 기본 스크롤을 그대로 씀)
 * - 4px 넘게 움직였을 때만 '끌기'로 보고, 그때는 놓았을 때의 클릭을 막음 (항목이 눌리지 않게)
 * - 스크롤할 내용이 아래 · 위에 더 있는지(more)도 알려줌 → 흐림 표시용
 */
export function useDragScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const drag = useRef<{ y: number; top: number; moved: boolean } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [more, setMore] = useState({ up: false, down: false })

  // 값이 그대로면 이전 객체를 돌려줘서 다시 그리지 않음 (매번 새 객체를 넣으면 그리기가 끝없이 반복됨)
  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const up = el.scrollTop > 2
    const down = el.scrollTop + el.clientHeight < el.scrollHeight - 2
    setMore((prev) => (prev.up === up && prev.down === down ? prev : { up, down }))
  }, [])

  // 처음 한 번: 칸 크기 · 내용 크기가 바뀔 때마다 다시 잼 (목록 내용이 바뀌어도 안쪽 요소 크기가 바뀌므로 감지됨)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    for (const child of el.children) ro.observe(child)
    return () => ro.disconnect()
  }, [measure])

  const onPointerDown = (e: React.PointerEvent<T>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !ref.current) return
    drag.current = { y: e.clientY, top: ref.current.scrollTop, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent<T>) => {
    const d = drag.current
    const el = ref.current
    if (!d || !el) return
    const dy = e.clientY - d.y
    if (!d.moved && Math.abs(dy) < 4) return
    if (!d.moved) {
      d.moved = true
      setDragging(true)
      el.setPointerCapture(e.pointerId)
    }
    el.scrollTop = d.top - dy
  }
  const end = (e: React.PointerEvent<T>) => {
    if (drag.current?.moved && ref.current?.hasPointerCapture(e.pointerId)) ref.current.releasePointerCapture(e.pointerId)
    setDragging(false)
    // moved 상태는 바로 뒤에 오는 click에서 확인한 뒤 지움
    setTimeout(() => (drag.current = null), 0)
  }
  const onClickCapture = (e: React.MouseEvent<T>) => {
    if (drag.current?.moved) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  return {
    ref,
    dragging,
    more,
    props: { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end, onClickCapture, onScroll: measure },
  }
}
