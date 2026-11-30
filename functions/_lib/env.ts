export interface Env {
  DB: D1Database
  GOOGLE_CLIENT_ID: string
  GOOGLE_CLIENT_SECRET: string
  ALLOWED_EMAILS?: string
  APP_URL?: string
  /** 로컬 개발 전용 도구 (npm run dev:local 이 1로 설정). 배포 환경에는 넣지 마세요. */
  DEV_TOOLS?: string
  /** 보호소 공동 목표 주(그 주 월요일 YYYY-MM-DD) — 테스트에서만 바꿈. 없으면 shelter.ts 의 GOAL.week */
  SHELTER_GOAL_WEEK?: string
}

export interface User {
  id: string
  email: string
  name: string | null
  picture: string | null
}

export interface Data extends Record<string, unknown> {
  user: User
}

export type Handler<P extends string = never> = PagesFunction<Env, P, Data>
