import { useEffect, useState } from 'react'
import { todayStr } from './date'

/**
 * 오늘 날짜('YYYY-MM-DD') — 화면을 켜 둔 채 자정이 지나면 새 날짜로 바뀜
 * 자정 타이머 + 탭으로 돌아오거나 창에 포커스가 올 때 다시 확인
 * (잠자기 · 백그라운드 탭에서는 타이머가 늦게 울릴 수 있어서 둘 다 씀)
 */
export function useToday(): string {
  const [today, setToday] = useState(todayStr)
  useEffect(() => {
    const check = () => setToday(todayStr()) // 같은 날이면 값이 같아 다시 그리지 않음
    let timer = 0
    const schedule = () => {
      const now = new Date()
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
      timer = window.setTimeout(() => {
        check()
        schedule()
      }, nextMidnight.getTime() - now.getTime())
    }
    const onVisible = () => document.visibilityState === 'visible' && check()
    schedule()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', check)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', check)
    }
  }, [])
  return today
}
