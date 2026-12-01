import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { Layout } from './components/Layout'
import { DailyReward } from './components/DailyReward'
import { api, ApiError, type Me } from './lib/api'
import { onRewardDialogRequest } from './lib/notices'
import { notifyDataChanged } from './lib/quickAdd'
import { useToday } from './lib/useToday'
import DashboardPage from './pages/DashboardPage'

// 첫 화면(대시보드) 말고는 그 페이지에 들어갈 때 코드를 받음 → 첫 로딩이 가벼워짐
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const TasksPage = lazy(() => import('./pages/TasksPage'))
const TimeBlocksPage = lazy(() => import('./pages/TimeBlocksPage'))
const StatsPage = lazy(() => import('./pages/StatsPage'))
const AnimalsPage = lazy(() => import('./pages/AnimalsPage'))
const ShopPage = lazy(() => import('./pages/ShopPage'))
const ShelterPage = lazy(() => import('./pages/ShelterPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const PrivacyPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.PrivacyPage })))
const TermsPage = lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.TermsPage })))

const PUBLIC_PATHS: Record<string, React.ComponentType> = {
  '/privacy': PrivacyPage,
  '/terms': TermsPage,
}

const FullLoading = () => <div className="grid min-h-dvh place-items-center text-sm text-ink-subtle">불러오는 중…</div>

export default function App() {
  const { pathname } = useLocation()
  const [user, setUser] = useState<Me | null | undefined>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [rewardHidden, setRewardHidden] = useState(false)

  const loadUser = useCallback(() => {
    api
      .get<Me>('/me')
      .then(setUser)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) setUser(null)
        else setLoadError(e.message)
      })
  }, [])

  useEffect(() => {
    loadUser()
    const onExpired = () => setUser(null)
    window.addEventListener('auth:expired', onExpired)
    return () => window.removeEventListener('auth:expired', onExpired)
  }, [loadUser])

  // 켜 둔 채 날짜가 바뀌면 사용자 정보(오늘의 보상 등)를 다시 받아 새 날의 보상 창이 뜨게 함
  const today = useToday()
  const firstDay = useRef(today)
  useEffect(() => {
    if (today === firstDay.current) return
    setRewardHidden(false) // 어제 "나중에 받기"를 눌렀어도 새 날의 보상은 다시 보여줌
    loadUser()
  }, [today, loadUser])

  // 상단 바 알림의 '보상 받기' → 접어둔 보상 창 다시 열기
  useEffect(
    () =>
      onRewardDialogRequest(() => {
        try {
          for (const k of Object.keys(sessionStorage)) if (k.startsWith('dailumi:reward-later:')) sessionStorage.removeItem(k)
        } catch {
          /* 저장소 사용 불가 */
        }
        setRewardHidden(false)
      }),
    [],
  )

  // 개인정보처리방침/약관은 로그인 없이 볼 수 있어야 함
  const PublicPage = PUBLIC_PATHS[pathname]
  if (PublicPage)
    return (
      <Suspense fallback={<FullLoading />}>
        <PublicPage />
      </Suspense>
    )

  if (loadError)
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center text-sm text-ink-muted">서버에 연결할 수 없습니다: {loadError}</div>
    )
  if (user === undefined) return <FullLoading />
  if (user === null)
    return (
      <Suspense fallback={<FullLoading />}>
        <LoginPage />
      </Suspense>
    )

  const signedOut = () => {
    setUser(null)
    history.replaceState(null, '', '/')
  }

  // 오늘 첫 접속 보상 — '나중에 받기'를 누르면 이번 방문(탭)에서는 다시 띄우지 않음
  const laterKey = `dailumi:reward-later:${user.dailyReward.date}`
  let later = false
  try {
    later = sessionStorage.getItem(laterKey) === '1'
  } catch {
    /* 저장소 사용 불가 */
  }
  const showReward = !user.dailyReward.claimed && !later && !rewardHidden

  return (
    <>
      <Routes>
        <Route element={<Layout user={user} onLogout={signedOut} />}>
          <Route
            path="/dashboard"
            element={<DashboardPage user={user} guideReady={!showReward} onUserPatch={(patch) => setUser({ ...user, ...patch })} />}
          />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/blocks" element={<TimeBlocksPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/animals" element={<AnimalsPage user={user} onUserPatch={(patch) => setUser({ ...user, ...patch })} />} />
          <Route path="/shop" element={<ShopPage user={user} onUserPatch={(patch) => setUser({ ...user, ...patch })} />} />
          <Route path="/shelter" element={<ShelterPage user={user} onUserPatch={(patch) => setUser({ ...user, ...patch })} />} />
          <Route path="/settings" element={<SettingsPage user={user} onSignedOut={signedOut} />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
      {showReward && (
        <DailyReward
          animal={user.animal}
          outfit={user.outfits[user.animal]}
          onDone={(r) => {
            setUser({
              ...user,
              coins: r.coins,
              donatable: r.donatable,
              dailyBoxes: r.dailyBoxes,
              dailyReward: { ...user.dailyReward, claimed: true },
            })
            notifyDataChanged() // 상단 바 알림의 '보상' 항목 지우기
          }}
          onLater={() => {
            try {
              sessionStorage.setItem(laterKey, '1')
            } catch {
              /* 저장소 사용 불가 — 이번 화면에서만 닫기 */
            }
            setRewardHidden(true)
          }}
        />
      )}
    </>
  )
}
