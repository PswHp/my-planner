import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { Layout } from './components/Layout'
import { DailyReward } from './components/DailyReward'
import { api, ApiError, type Me } from './lib/api'
import { onRewardDialogRequest } from './lib/notices'
import { notifyDataChanged } from './lib/quickAdd'
import CalendarPage from './pages/CalendarPage'
import DashboardPage from './pages/DashboardPage'
import { PrivacyPage, TermsPage } from './pages/LegalPages'
import LoginPage from './pages/LoginPage'
import SettingsPage from './pages/SettingsPage'
import AnimalsPage from './pages/AnimalsPage'
import ShelterPage from './pages/ShelterPage'
import ShopPage from './pages/ShopPage'
import StatsPage from './pages/StatsPage'
import TasksPage from './pages/TasksPage'
import TimeBlocksPage from './pages/TimeBlocksPage'

const PUBLIC_PATHS: Record<string, () => React.JSX.Element> = {
  '/privacy': PrivacyPage,
  '/terms': TermsPage,
}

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
  if (PublicPage) return <PublicPage />

  if (loadError)
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center text-sm text-ink-muted">서버에 연결할 수 없습니다: {loadError}</div>
    )
  if (user === undefined) return <div className="grid min-h-dvh place-items-center text-sm text-ink-subtle">불러오는 중…</div>
  if (user === null) return <LoginPage />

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
