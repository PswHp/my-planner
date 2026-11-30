import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AnimalArt, BUSH, CLOUD, FLOWER, FLOWER_PINK, GRASS, HEART, Logo, PixelArt, PixelStrip, SPROUT, TREE } from '../components/Pixel'
import { COIN, GIFTS } from '../components/rewardSprites'
import { SITE } from '../lib/site'

/**
 * 첫 방문 화면 = 서비스 소개 + Google 로그인
 * 기능 그림은 스크린샷 대신 실제 화면과 같은 토큰으로 그린 작은 미리보기 (다크 모드 · 화면 크기 대응)
 */
const ERRORS: Record<string, string> = {
  cancelled: '로그인이 취소되었습니다.',
  not_allowed: '이 구글 계정은 접근이 허용되지 않았습니다.',
  unverified: '이메일 인증이 완료된 구글 계정만 사용할 수 있습니다.',
  state: '로그인 요청이 만료되었습니다. 다시 시도해 주세요.',
  token: '구글 인증에 실패했습니다. 다시 시도해 주세요.',
}

function GoogleButton({ className = '' }: { className?: string }) {
  return (
    <a href="/api/auth/login" className={`btn-secondary gap-3 py-3 text-[15px] shadow-card ${className}`}>
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#FFC107"
          d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
        />
        <path
          fill="#FF3D00"
          d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
        />
        <path
          fill="#4CAF50"
          d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
        />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      Google로 시작하기
    </a>
  )
}

/** 하늘 · 나무 · 풀밭 위의 고양이 장면 */
function Scene({ className = '' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-gradient-to-b from-sky to-sky-end ${className}`}>
      <PixelArt sprite={CLOUD} scale={3} className="absolute top-6 left-[12%] opacity-90 dark:!opacity-25" />
      <PixelArt sprite={CLOUD} scale={2} className="absolute top-12 right-[14%] opacity-80 dark:!opacity-20" />
      <PixelArt sprite={TREE} scale={4} className="absolute bottom-[14px] -left-3" />
      <PixelArt sprite={TREE} scale={3} className="absolute right-0 bottom-[14px]" />
      <PixelArt sprite={BUSH} scale={3} className="absolute right-[24%] bottom-[14px]" />
      <PixelArt sprite={FLOWER} scale={2} className="absolute bottom-[16px] left-[28%]" />
      <PixelArt sprite={FLOWER_PINK} scale={2} className="absolute right-[18%] bottom-[16px]" />
      <PixelStrip sprite={GRASS} scale={3} className="absolute inset-x-0 bottom-0" />
      <div className="absolute bottom-[10px] left-1/2 -translate-x-[45%]">
        <p className="absolute -top-11 left-1/2 -translate-x-1/2 animate-fade-in rounded-full bg-surface px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-ink shadow-card">
          오늘도 같이 해볼까요? <span aria-hidden="true">🐾</span>
        </p>
        <AnimalArt animal="cat" height={88} className="animate-bob" label="Dailumi 고양이" />
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------------------
   기능 미리보기 그림 — 실제 화면의 축소판
--------------------------------------------------------------------------- */
function MiniCalendar() {
  const marks: Record<number, string> = {
    3: 'bg-c-blue',
    8: 'bg-c-orange',
    12: 'bg-c-green',
    17: 'bg-c-violet',
    18: 'bg-c-violet',
    24: 'bg-c-red',
  }
  return (
    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-ink-muted" aria-hidden="true">
      {['일', '월', '화', '수', '목', '금', '토'].map((d, i) => (
        <span key={d} className={`pb-0.5 font-semibold ${i === 0 ? 'text-sunday' : ''}`}>
          {d}
        </span>
      ))}
      {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
        <span key={d} className={`flex h-7 flex-col items-center justify-center rounded-md ${d === 12 ? 'bg-brand text-on-brand' : ''}`}>
          {d}
          {marks[d] && <span className={`mt-0.5 h-1 w-3 rounded-full ${d === 12 ? 'bg-on-brand' : marks[d]}`} />}
        </span>
      ))}
    </div>
  )
}

function MiniBlocks() {
  const rows: [string, string, string, string][] = [
    ['09:00', '오전 집중 공부', 'bg-point-blue-soft text-point-blue-ink', 'h-10'],
    ['11:00', '팀 회의', 'bg-point-orange-soft text-point-orange-ink', 'h-7'],
    ['13:00', '운동', 'bg-brand-soft text-brand-ink', 'h-7'],
    ['15:00', '프로젝트 작업', 'bg-point-purple-soft text-point-purple-ink', 'h-12'],
  ]
  return (
    <div className="flex flex-col gap-1.5" aria-hidden="true">
      {rows.map(([time, title, tone, h]) => (
        <div key={time} className="flex items-start gap-2">
          <span className="w-9 shrink-0 pt-1 text-[10px] text-ink-subtle tabular-nums">{time}</span>
          <span className={`flex flex-1 items-start rounded-lg px-2.5 py-1.5 text-xs font-semibold ${tone} ${h}`}>{title}</span>
        </div>
      ))}
    </div>
  )
}

function MiniTasks() {
  const items: [string, boolean, string?][] = [
    ['보고서 초안 쓰기', true],
    ['장보기', true],
    ['영어 단어 30개', false, '오늘'],
    ['독서 20쪽', false, '내일'],
  ]
  return (
    <ul className="flex flex-col gap-1.5" aria-hidden="true">
      {items.map(([title, done, due]) => (
        <li key={title} className="flex items-center gap-2.5 rounded-lg bg-surface px-2.5 py-2 text-xs ring-1 ring-line">
          <span
            className={`grid h-4 w-4 shrink-0 place-items-center rounded-[5px] text-[10px] ${
              done ? 'bg-brand text-on-brand' : 'ring-1 ring-line-strong'
            }`}
          >
            {done && '✓'}
          </span>
          <span className={`flex-1 font-medium ${done ? 'text-ink-subtle line-through' : 'text-ink'}`}>{title}</span>
          {due && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${due === '오늘' ? 'bg-danger-soft text-danger' : 'bg-surface-muted text-ink-muted'}`}
            >
              {due}
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

function MiniReward() {
  return (
    <div className="flex items-center justify-center gap-4 py-2" aria-hidden="true">
      <PixelArt sprite={GIFTS[0]} scale={4} className="animate-bob-slow" />
      <div className="flex flex-col items-start gap-1.5">
        <span className="rounded-full bg-point-purple-soft px-2.5 py-1 text-xs font-bold text-point-purple-ink">SR · 리본 고양이 귀</span>
        <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
          <PixelArt sprite={COIN} scale={2} /> +30 코인
        </span>
      </div>
    </div>
  )
}

function MiniStats() {
  const bars = [40, 65, 50, 80, 70, 95, 60]
  return (
    <div className="flex h-24 items-end justify-between gap-1.5 px-1" aria-hidden="true">
      {bars.map((h, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1">
          <span className={`w-full rounded-t-[4px] ${i === 5 ? 'bg-brand' : 'bg-brand-soft'}`} style={{ height: `${h}%` }} />
          <span className="text-[9px] text-ink-subtle">{['월', '화', '수', '목', '금', '토', '일'][i]}</span>
        </div>
      ))}
    </div>
  )
}

const FEATURES: { title: string; text: string; art: ReactNode; wide?: boolean }[] = [
  { title: '일정 관리', text: '한 달을 한눈에. 반복 일정도 요일만 고르면 한 번에 추가돼요.', art: <MiniCalendar /> },
  { title: '타임 블록', text: '하루를 시간 단위로 나눠 계획해요. 일정과 자동으로 연결돼요.', art: <MiniBlocks /> },
  { title: '할 일 목록', text: '오늘 · 내일 · 이번 주로 알아서 정리되고, 끝내면 체크!', art: <MiniTasks /> },
  { title: '매일 접속 보상', text: '하루 한 번 선물 상자를 열어 코인과 동물 친구 액세서리를 모아요.', art: <MiniReward /> },
  { title: '통계', text: '이번 주에 얼마나 해냈는지 그래프로 돌아봐요.', art: <MiniStats /> },
]

const STEPS: [string, string, string][] = [
  ['📝', '계획하기', '일정 · 할 일 · 시간 블록으로 하루를 짜요'],
  ['✅', '해내기', '하나씩 체크하며 오늘을 채워요'],
  ['🎁', '보상 받기', '매일 선물을 열고 동물 친구를 꾸며요'],
]

export default function LoginPage() {
  const code = new URLSearchParams(location.search).get('login_error')
  const message = code ? (ERRORS[code] ?? '로그인에 실패했습니다.') : null

  return (
    <div className="min-h-dvh">
      {/* 상단 바 */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />
          <a href="/api/auth/login" className="btn-primary min-h-10 rounded-full px-4 text-sm">
            로그인
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* 히어로 */}
        <section className="grid items-center gap-8 py-10 md:grid-cols-[1.1fr_1fr] md:py-16">
          <div className="animate-pop-in">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-ink">
              <span aria-hidden="true">🐾</span>
              {SITE.tagline}
            </p>
            <h1 className="mt-4 text-[34px] leading-[1.2] font-extrabold tracking-tight text-ink md:text-5xl md:leading-[1.15]">
              동물 친구와 함께
              <br />
              <span className="text-brand">하루를 계획</span>해요
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-muted md:text-base">
              일정 · 할 일 · 타임 블록을 한곳에서 관리하고, 해낸 만큼 보상을 받아요. 계획이 게임처럼 즐거워지는 플래너, {SITE.nameKo}예요.
            </p>

            {message && <p className="alert-error mt-6 max-w-sm">{message}</p>}

            <div className="mt-7 flex max-w-sm flex-col gap-2.5">
              <GoogleButton className="w-full" />
              <p className="text-center text-xs text-ink-subtle">무료 · Google 계정으로 바로 시작</p>
            </div>
          </div>

          <div className="card animate-pop-in overflow-hidden p-0 shadow-raised">
            <Scene className="h-56 md:h-72" />
            <div className="grid grid-cols-3 divide-x divide-line text-center">
              {[
                [SPROUT, '계획'],
                [HEART, '성장'],
                [COIN, '보상'],
              ].map(([sprite, label]) => (
                <div key={label as string} className="flex flex-col items-center gap-1.5 py-3.5 text-xs font-semibold text-ink-muted">
                  <PixelArt sprite={sprite as typeof COIN} scale={2} />
                  {label as string}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 기능 */}
        <section className="py-10 md:py-14" aria-labelledby="features-title">
          <h2 id="features-title" className="text-center text-2xl font-bold tracking-tight md:text-3xl">
            하루를 채우는 다섯 가지 도구
          </h2>
          <p className="mt-2 text-center text-sm text-ink-muted">필요한 것만 담았어요. 복잡한 설정 없이 바로 쓸 수 있어요.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="card flex flex-col gap-4 p-5">
                <div className="rounded-card bg-surface-muted p-3.5">{f.art}</div>
                <div>
                  <h3 className="text-base font-bold">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">{f.text}</p>
                </div>
              </article>
            ))}
            {/* 곧 추가될 기능 */}
            <article className="card flex flex-col justify-center gap-3 border-dashed p-5 text-center">
              <div className="flex justify-center">
                <AnimalArt animal="cat" height={66} className="animate-bob" />
              </div>
              <h3 className="text-base font-bold">
                동물 수집 · 꾸미기{' '}
                <span className="ml-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink-subtle">준비 중</span>
              </h3>
              <p className="text-sm leading-relaxed text-ink-muted">다양한 동물 친구를 모으고, 모은 액세서리로 꾸밀 수 있게 될 거예요.</p>
            </article>
          </div>
        </section>

        {/* 이렇게 써요 */}
        <section className="py-10 md:py-14" aria-labelledby="steps-title">
          <h2 id="steps-title" className="text-center text-2xl font-bold tracking-tight md:text-3xl">
            이렇게 써요
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map(([icon, title, text], i) => (
              <li key={title} className="card flex items-start gap-4 p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-xl" aria-hidden="true">
                  {icon}
                </span>
                <div>
                  <p className="text-xs font-bold text-brand">STEP {i + 1}</p>
                  <h3 className="mt-0.5 text-base font-bold">{title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* 마무리 CTA */}
        <section className="py-10 md:py-14">
          <div className="card overflow-hidden p-0 text-center shadow-raised">
            <Scene className="h-36" />
            <div className="px-6 pt-6 pb-8">
              <h2 className="text-2xl font-bold tracking-tight">오늘부터 같이 해볼까요?</h2>
              <p className="mt-2 text-sm text-ink-muted">로그인 한 번이면 바로 시작할 수 있어요.</p>
              <GoogleButton className="mx-auto mt-6 w-full max-w-xs" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8 pb-[calc(2rem+env(safe-area-inset-bottom))] text-center text-xs leading-relaxed text-ink-subtle">
        <p>
          로그인하면{' '}
          <Link to="/terms" className="underline hover:text-ink">
            이용약관
          </Link>
          과{' '}
          <Link to="/privacy" className="underline hover:text-ink">
            개인정보처리방침
          </Link>
          에 동의하는 것으로 간주됩니다.
        </p>
        <p className="mt-2">
          © {new Date().getFullYear()} {SITE.name} ({SITE.nameKo})
        </p>
      </footer>
    </div>
  )
}
