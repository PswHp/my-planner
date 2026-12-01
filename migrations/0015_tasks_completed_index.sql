-- 완료 이력(할 일 페이지 '완료' 탭, 최근 완료 순 더 보기)과 연속 달성일(/api/tasks/streak)을
-- 완료한 할 일 전체를 훑지 않고 인덱스로 찾도록
CREATE INDEX idx_tasks_user_completed ON tasks(user_id, completed_at);
