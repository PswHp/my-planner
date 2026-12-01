-- 끝난 주의 보호소 순위 저장 — 지난주 배지(/api/me) · 보호소 화면이 함께 씀
-- 끝난 주에는 기부가 더 생기지 않으므로 처음 조회할 때 한 번 계산해 재사용 (전 사용자 집계를 매번 하지 않도록)
-- 탈퇴로 기부 기록이 지워지면 두 표를 비워서 다음 조회 때 다시 계산 (functions/_lib/shelter.ts invalidateWeekRanks)
CREATE TABLE shelter_week_ranks (
  week    TEXT    NOT NULL,  -- 그 주 월요일 (한국 시간) 'YYYY-MM-DD'
  user_id TEXT    NOT NULL,
  total   INTEGER NOT NULL,
  rank    INTEGER NOT NULL,  -- 공동 순위 (1, 1, 3 …)
  PRIMARY KEY (week, user_id)
);

-- 순위를 계산해 둔 주 (기부자가 없는 주도 기록해서 다시 계산하지 않음)
CREATE TABLE shelter_ranked_weeks (
  week      TEXT PRIMARY KEY,
  ranked_at TEXT NOT NULL DEFAULT (datetime('now'))
);
