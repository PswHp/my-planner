-- 대표 동물 — 대시보드 · 보상 창 등에 나오는 동물. 기본은 고양이.
-- 목록은 functions/_lib/animals.ts (N등급 7마리는 모든 사용자에게 기본 제공)
ALTER TABLE users ADD COLUMN animal TEXT NOT NULL DEFAULT 'cat';
