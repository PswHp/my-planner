-- 임시 그림 액세서리 정리: 민트 모자 · 베리 베레모 · 세이지 조끼를 목록에서 뺌
-- (실제 그림 액세서리 34종을 추가하면서 대체. 보호소 공동 목표 보상은 세이지 조끼 → 파란 이름표 목걸이)
-- 배포 시점 운영 DB에는 가진 사람이 없었음 — 혹시 남은 기록만 지움
DELETE FROM user_equips WHERE accessory_id IN ('mint_hat', 'berry_beret', 'sage_vest');
DELETE FROM user_accessories WHERE accessory_id IN ('mint_hat', 'berry_beret', 'sage_vest');
