-- 기간과 겹치는 일정 조회(시작 <= 기간 끝 AND 끝 >= 기간 시작)를 '끝' 기준으로 찾도록
-- (user_id, start_at) 로 찾으면 기간 끝 전에 시작한 지난 일정 전체를 훑음 → 쌓일수록 늘어남
-- (user_id, end_at) 로 찾으면 기간 시작 뒤에 끝나는 일정(이번 기간 + 앞으로의 일정)만 훑음
-- 대표 데이터(지난 2년 2,190개 + 앞으로 139개)에서 6주 조회 2,229행 → 144행, 하루 조회 2,195행 → 137행
-- 쿼리는 start_at 조건에 +를 붙여 이 인덱스를 고르게 함 (functions/api/events/index.ts · notices.ts)
CREATE INDEX idx_events_user_end ON events(user_id, end_at);
