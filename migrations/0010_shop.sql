-- 출시용 보상 · 상점 · 뽑기 · 기부
--
-- users 에 추가
--   diamonds        보유 다이아
--   coins_donatable 보유 코인 중 기부에 쓸 수 있는 몫 (일일 접속 보상 · 일일 상자 중복 보상으로 받은 코인). 항상 0 ≤ 이 값 ≤ coins
--   daily_boxes     아직 열지 않은 일일 접속 상자 수
--   pity            SSR 동물 선택까지 누적 뽑기 횟수 (60마다 1번 선택, 초과분 이월)
ALTER TABLE users ADD COLUMN diamonds INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN coins_donatable INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN daily_boxes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN pity INTEGER NOT NULL DEFAULT 0;

-- 지금까지의 코인은 모두 일일 접속 보상으로 받은 것 → 기부 가능
UPDATE users SET coins_donatable = coins;

-- 출시 목록에서 빠진 동물(여우 · 햄스터 · 펭귄)을 고른 사용자는 고양이로, 그 동물의 착용 기록은 정리
UPDATE users SET animal = 'cat' WHERE animal IN ('fox', 'hamster', 'penguin');
DELETE FROM user_equips WHERE animal IN ('fox', 'hamster', 'penguin');

-- 보유 동물 (N등급은 기본 제공이라 기록하지 않음)
CREATE TABLE user_animals (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  animal_id   TEXT NOT NULL,
  acquired_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, animal_id)
);

-- 일일 첫 접속 — (사용자, 한국 날짜)가 고유해서 하루 한 번만 지급
CREATE TABLE daily_logins (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  login_date TEXT NOT NULL,             -- 'YYYY-MM-DD' (Asia/Seoul)
  claim_id   TEXT NOT NULL UNIQUE,      -- 이 기록을 만든 요청의 무작위 ID
  coins      INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, login_date)
);
-- 이전 방식으로 이미 보상을 받은 날은 받은 것으로 둠 (오늘 두 번 받지 않게)
INSERT OR IGNORE INTO daily_logins (user_id, login_date, claim_id, coins, created_at)
  SELECT user_id, reward_date, claim_id, coins, created_at FROM daily_rewards;

-- 잔액을 바꾸는 요청 하나 = 행 하나. 조건(잔액 등)을 만족할 때만 만들어지고, 같은 요청의 나머지 처리가 이 행이 있을 때만 실행됨
CREATE TABLE ops (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,             -- daily_box / coin_box / exchange / ssr_pick / donation
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_ops_user ON ops(user_id);

-- 상자 · 뽑기에서 나온 것 (한 요청의 결과는 op_id · seq 순서)
CREATE TABLE draws (
  op_id      TEXT NOT NULL,
  seq        INTEGER NOT NULL,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source     TEXT NOT NULL,             -- daily_box / coin_box / ssr_pick
  kind       TEXT NOT NULL,             -- accessory / animal
  item_id    TEXT NOT NULL,
  rarity     TEXT NOT NULL,
  duplicate  INTEGER NOT NULL,
  coins      INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (op_id, seq)
);
CREATE INDEX idx_draws_user ON draws(user_id);

-- 코인 출처 기록 (+ 획득 / - 사용). donatable: 이 금액이 기부 가능 코인에 더해지거나 빠진 만큼
CREATE TABLE coin_ledger (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  op_id      TEXT,
  source     TEXT NOT NULL,             -- legacy / daily_login / daily_box_dup / coin_box / coin_box_dup / exchange / ssr_pick_dup / donation
  amount     INTEGER NOT NULL,
  donatable  INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_coin_ledger_user ON coin_ledger(user_id);
INSERT INTO coin_ledger (user_id, source, amount, donatable)
  SELECT id, 'legacy', coins, coins FROM users WHERE coins > 0;

-- 보호소 기부 (week: 그 주 월요일 'YYYY-MM-DD', 한국 시간)
CREATE TABLE donations (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  op_id      TEXT NOT NULL UNIQUE,
  week       TEXT NOT NULL,
  amount     INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_donations_week ON donations(week, user_id);
