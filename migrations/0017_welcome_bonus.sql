-- 첫 가입 환영 코인 (5000코인, 계정당 1회)
-- welcome_claimed: 1 = 이미 받음(또는 받을 수 없음). 새로 가입하는 사용자는 0으로 시작합니다.
ALTER TABLE users ADD COLUMN welcome_claimed INTEGER NOT NULL DEFAULT 0;

-- 이 기능 이전에 가입한 사용자는 '첫 가입'이 아니므로 받은 것으로 둠
UPDATE users SET welcome_claimed = 1;
