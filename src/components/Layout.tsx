import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { api, type Me, type User } from '../lib/api'
import { SITE } from '../lib/site'
import {
  BagIcon,
  CalendarIcon,
  ChartIcon,
  CheckIcon,
  ChevronRight,
  ClockIcon,
  DocIcon,
  FriendsIcon,
  GearIcon,
  GridIcon,
  HomeIcon,
  LogoutIcon,
  MoonIcon,
  SunIcon,
  PawIcon,
  ShelterIcon,
  ShopIcon,
  TrophyIcon,
  UserIcon,
} from './Icons'
import { GRASS, Logo, PixelStrip } from './Pixel'
import { PullCord } from './PullCord'
import { MenuSoundRow, SidebarSound } from './SoundControl'
import { TopBar } from './TopBar'
import { switchMode, useMode } from '../lib/mode'

/**
 * 내비게이션 메뉴 정의 — 메뉴를 추가/변경할 때는 이 배열만 수정하면
 * PC 사이드바, 태블릿 아이콘 바, 모바일 하단 탭/전체 메뉴에 모두 반영됩니다.
 *   tab: true 인 항목만 모바일 하단 탭에 표시 (나머지는 '전체' 메뉴)
 *   game: true 인 항목은 구분선 아래 게임 묶음(나의 동물 · 보관함 · 업적 · 친구)에 표시
 */
interface NavItem {
  to: string
  label: string
  short: string
  icon: ReactNode
  tab: boolean
  game?: boolean
}
const NAV: NavItem[] = [
  {
    to: '/dashboard',
    label: '대시보드',
    short: '홈',
    icon: <HomeIcon />,
    tab: true,
  },
  {
    to: '/calendar',
    label: '일정 관리',
    short: '캘린더',
    icon: <CalendarIcon />,
    tab: true,
  },
  {
    to: '/tasks',
    label: '할 일 목록',
    short: '할 일',
    icon: <CheckIcon />,
    tab: true,
  },
  {
    to: '/blocks',
    label: '타임 블록',
    short: '타임블록',
    icon: <ClockIcon />,
    tab: true,
  },
  {
    to: '/stats',
    label: '통계',
    short: '통계',
    icon: <ChartIcon />,
    tab: false,
  },
  {
    to: '/animals',
    label: '나의 데일루미',
    short: '데일루미',
    icon: <PawIcon />,
    tab: false,
    game: true,
  },
  {
    to: '/shop',
    label: '상점',
    short: '상점',
    icon: <ShopIcon />,
    tab: false,
    game: true,
  },
  {
    to: '/shelter',
    label: '보호소',
    short: '보호소',
    icon: <ShelterIcon />,
    tab: false,
    game: true,
  },
]

const PLANNER_NAV = NAV.filter((n) => !n.game)
const GAME_NAV = NAV.filter((n) => n.game)

/** 준비 중인 게임 메뉴 — 아직 기능이 없어 누를 수 없게 표시만 합니다. 기능을 만들면 NAV로 옮기세요(game: true). */
const SOON: { label: string; icon: ReactNode }[] = [
  { label: '보관함', icon: <BagIcon /> },
  { label: '업적', icon: <TrophyIcon /> },
  { label: '친구', icon: <FriendsIcon /> },
]

export function Layout({ user, onLogout }: { user: Me; onLogout: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  // 페이지가 바뀌면 모바일 전체 메뉴 닫기
  useEffect(() => setMenuOpen(false), [pathname])

  const logout = async () => {
    await api.post('/auth/logout', {}).catch(() => {})
    onLogout()
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar user={user} />

      <main className="min-w-0 flex-1 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 md:px-8 md:pb-10">
        {/* 상단 고정 바: 오늘 날짜 + 추가(일정 / 할 일) */}
        <TopBar />
        <div className="mx-auto w-full max-w-6xl">
          {/* 페이지 코드는 들어갈 때 받으므로(App.tsx lazy) 그동안 메뉴 · 상단 바는 그대로 두고 본문만 대기 표시 */}
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      <MobileTabBar onOpenMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
      {menuOpen && <MobileMenu user={user} onClose={() => setMenuOpen(false)} onLogout={logout} />}
    </div>
  )
}

/* ---------------------------------------------------------------------------
   PC · 태블릿 사이드바
   - md(768px)~lg(1024px): 아이콘만 보이는 축소형 (72px)
   - lg 이상: 아이콘 + 텍스트 (240px)
--------------------------------------------------------------------------- */
const sideItem =
  'group relative flex h-11 items-center justify-center gap-3 rounded-[12px] text-[15px] font-medium transition duration-150 lg:justify-start lg:px-3.5'

/** 선택한 메뉴 왼쪽의 탭 인디케이터 줄 */
const ActiveBar = () => (
  <span className="absolute top-2.5 bottom-2.5 left-0 w-1 animate-bar-in rounded-r-full bg-brand" aria-hidden="true" />
)

/** 사이드바 메뉴 한 줄 */
const sideLink = (n: NavItem) => (
  <NavLink
    key={n.to}
    to={n.to}
    title={n.label}
    className={({ isActive }) =>
      `${sideItem} ${isActive ? 'bg-brand-soft/50 font-semibold text-brand-ink' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'}`
    }
  >
    {({ isActive }) => (
      <>
        {isActive && <ActiveBar />}
        <span className={`shrink-0 transition ${isActive ? 'text-brand' : 'group-hover:-translate-y-px'}`}>{n.icon}</span>
        <span className="hidden lg:inline">{n.label}</span>
      </>
    )}
  </NavLink>
)

function Sidebar({ user }: { user: Me }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col overflow-hidden border-r border-line bg-sidebar md:flex lg:w-60">
      {/* 상단: 로고 */}
      {/* 다크 모드 전환 줄 — 사이드바 위쪽 오른편 */}
      <PullCord className="right-0 lg:right-3" />

      <Link
        to="/dashboard"
        className="mt-6 mr-[32px] mb-6 ml-1.5 flex items-center rounded-control p-px transition hover:bg-surface-hover lg:mt-5 lg:mr-11 lg:ml-4 lg:p-1.5"
        aria-label={`${SITE.name} 홈`}
      >
        <span className="lg:hidden">
          <Logo compact />
        </span>
        <span className="hidden min-w-0 lg:block">
          <Logo subtitle />
        </span>
      </Link>

      {/* 중앙: 메뉴 */}
      <nav className="flex flex-col gap-1 px-3 lg:px-4" aria-label="주 메뉴" data-tour="nav">
        {PLANNER_NAV.map(sideLink)}

        {/* 게임 묶음 */}
        <div className="mx-1 my-2 border-t border-line-strong" aria-hidden="true" />

        {GAME_NAV.map(sideLink)}

        {SOON.map((s) => (
          <div
            key={s.label}
            className={`${sideItem} cursor-not-allowed text-ink-subtle/70`}
            title={`${s.label} — 준비 중이에요`}
            aria-disabled="true"
          >
            <span className="shrink-0 opacity-70">{s.icon}</span>
            <span className="hidden flex-1 lg:inline">{s.label}</span>
            <span className="hidden rounded-full bg-surface-sunken px-2 py-0.5 text-[10px] font-semibold text-ink-subtle lg:inline">
              준비 중
            </span>
          </div>
        ))}
      </nav>

      {/* 하단: 잔디 장식 + 프로필 */}
      <div className="mt-auto">
        <PixelStrip sprite={GRASS} scale={3} className="opacity-90" />
        <div className="border-t border-line bg-sidebar px-3 py-3 lg:px-4">
          <SidebarSound />
          <NavLink
            to="/settings"
            title="프로필 · 설정"
            className={({ isActive }) =>
              `relative flex items-center justify-center gap-3 rounded-[12px] p-1.5 transition duration-150 lg:justify-start lg:p-2 ${
                isActive ? 'bg-brand-soft/50' : 'hover:bg-surface-hover'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <ActiveBar />}
                <Avatar user={user} size={38} />
                <span className="hidden min-w-0 flex-1 lg:block">
                  <span className="flex items-center gap-1 truncate text-sm font-semibold">
                    <span className="truncate">{displayName(user)}</span>
                    <BadgeMedal rank={user.badge} />
                  </span>
                  <span className="block text-xs text-ink-subtle">프로필 · 설정</span>
                </span>
                <span className="hidden text-ink-subtle lg:block">
                  <GearIcon />
                </span>
              </>
            )}
          </NavLink>
        </div>
      </div>
    </aside>
  )
}

/* ---------------------------------------------------------------------------
   모바일 하단 탭 — 주요 기능 4개 + 전체 메뉴
--------------------------------------------------------------------------- */
function MobileTabBar({ onOpenMenu, menuOpen }: { onOpenMenu: () => void; menuOpen: boolean }) {
  const itemClass = (active: boolean) =>
    `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition duration-150 ${
      active ? 'text-brand-ink' : 'text-ink-subtle'
    }`
  const iconClass = (active: boolean) =>
    `grid h-7 w-12 place-items-center rounded-full transition duration-150 ${active ? 'bg-brand-soft text-brand' : ''}`

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="주 메뉴"
      data-tour="nav"
    >
      {NAV.filter((n) => n.tab).map((n) => (
        <NavLink key={n.to} to={n.to} className={({ isActive }) => itemClass(isActive)}>
          {({ isActive }) => (
            <>
              <span className={iconClass(isActive)}>{n.icon}</span>
              {n.short}
            </>
          )}
        </NavLink>
      ))}
      <button type="button" onClick={onOpenMenu} className={itemClass(menuOpen)} aria-haspopup="dialog" aria-expanded={menuOpen}>
        <span className={iconClass(menuOpen)}>
          <GridIcon />
        </span>
        전체
      </button>
    </nav>
  )
}

/* ---------------------------------------------------------------------------
   모바일 전체 메뉴 (바텀시트) — 하단 탭에 없는 기능 모음
--------------------------------------------------------------------------- */
function MobileMenu({ user, onClose, onLogout }: { user: Me; onClose: () => void; onLogout: () => void }) {
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    sheetRef.current?.querySelector<HTMLElement>('a, button')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const rowBase = 'flex min-h-12 w-full items-center gap-3 rounded-control px-3 text-sm font-medium transition'
  const row = `${rowBase} text-ink hover:bg-surface-hover`

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end bg-scrim/35 md:hidden"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="전체 메뉴"
        className="max-h-[85dvh] w-full animate-sheet-in overflow-y-auto rounded-t-sheet bg-surface px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-pop"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" aria-hidden="true" />

        <Link
          to="/settings"
          className="mb-3 flex items-center gap-3 rounded-card bg-field p-3 ring-1 ring-line transition hover:bg-surface-hover"
        >
          <Avatar user={user} size={44} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 truncate font-semibold">
              <span className="truncate">{displayName(user)}</span>
              <BadgeMedal rank={user.badge} />
            </span>
            <span className="block truncate text-xs text-ink-subtle">{user.email}</span>
          </span>
          <ChevronRight />
        </Link>

        <ModeSwitchRow />
        <MenuSoundRow />

        <div className="space-y-0.5">
          {PLANNER_NAV.filter((n) => !n.tab).map((n) => (
            <Link key={n.to} to={n.to} className={row}>
              <span className="text-brand">{n.icon}</span>
              {n.label}
            </Link>
          ))}
        </div>

        {/* 게임 묶음 */}
        <div className="mt-2 space-y-0.5 border-t border-line pt-2">
          {GAME_NAV.map((n) => (
            <Link key={n.to} to={n.to} className={row}>
              <span className="text-brand">{n.icon}</span>
              {n.label}
            </Link>
          ))}
        </div>

        <p className="mt-3 mb-2 px-3 text-xs font-semibold text-ink-subtle">준비 중이에요</p>
        <ul className="grid grid-cols-4 gap-2">
          {SOON.map((s) => (
            <li
              key={s.label}
              aria-disabled="true"
              className="flex flex-col items-center gap-1 rounded-control bg-surface-muted py-3 text-[11px] font-medium text-ink-subtle"
            >
              <span className="opacity-70">{s.icon}</span>
              {s.label}
            </li>
          ))}
        </ul>

        <div className="mt-3 space-y-0.5 border-t border-line pt-2">
          <Link to="/settings" className={row}>
            <span className="text-ink-muted">
              <GearIcon />
            </span>
            프로필 · 설정
          </Link>
          <Link to="/privacy" className={row}>
            <span className="text-ink-muted">
              <DocIcon />
            </span>
            개인정보처리방침
          </Link>
          <Link to="/terms" className={row}>
            <span className="text-ink-muted">
              <DocIcon />
            </span>
            이용약관
          </Link>
          <button type="button" onClick={onLogout} className={`${rowBase} cursor-pointer text-danger hover:bg-danger-soft`}>
            <LogoutIcon />
            로그아웃
          </button>
        </div>
      </div>
    </div>
  )
}

/** 모바일 전체 메뉴의 다크 모드 스위치 */
function ModeSwitchRow() {
  const dark = useMode() === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      onClick={() => switchMode()}
      className="mb-1 flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-control px-3 text-sm font-medium text-ink transition hover:bg-surface-hover"
    >
      <span className="text-brand" aria-hidden="true">
        {dark ? <MoonIcon /> : <SunIcon />}
      </span>
      다크 모드
      <span
        className={`relative ml-auto h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${dark ? 'bg-brand' : 'bg-surface-sunken ring-1 ring-line-strong'}`}
        aria-hidden="true"
      >
        <span
          className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-field shadow-raised transition-transform duration-200 ${dark ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  )
}

/* ---------------------------------------------------------------------------
   공통 조각
--------------------------------------------------------------------------- */
export const displayName = (user: User) => user.name || user.email.split('@')[0]

/** 보호소 주간 기부 1~3위 배지 (지난주 순위, 이번 주 내내) */
export function BadgeMedal({ rank, className = '' }: { rank: 1 | 2 | 3 | null | undefined; className?: string }) {
  if (!rank) return null
  return (
    <span
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={`지난주 보호소 기부 ${rank}위 배지`}
      title={`지난주 보호소 기부 ${rank}위`}
    >
      {['🥇', '🥈', '🥉'][rank - 1]}
    </span>
  )
}

/** 프로필 이미지 (없으면 기본 아이콘) — 향후 캐릭터/꾸미기 아바타로 교체하기 쉬운 단일 컴포넌트 */
export function Avatar({ user, size = 36 }: { user: User; size?: number }) {
  const [broken, setBroken] = useState(false)
  if (user.picture && !broken)
    return (
      <img
        src={user.picture}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover ring-2 ring-surface"
        style={{ width: size, height: size }}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    )
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-brand-soft text-brand"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <UserIcon />
    </span>
  )
}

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
