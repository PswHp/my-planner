-- 몸(body) 부위를 없애고 세이지 조끼를 목(neck) 부위로 옮김
-- 착용 기록: 그 데일루미가 목에 아무것도 안 하고 있으면 조끼를 목으로 옮기고,
--           이미 목에 다른 것을 하고 있으면 조끼만 벗김 (부위마다 하나씩이라서)
-- 보유 기록(user_accessories)은 그대로라 조끼를 잃는 사람은 없음
UPDATE OR IGNORE user_equips SET slot = 'neck' WHERE slot = 'body';
DELETE FROM user_equips WHERE slot = 'body';
