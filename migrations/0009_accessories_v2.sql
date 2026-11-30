-- 액세서리 목록 교체 (임시 7개 → 직접 그린 10개) + 동물별 착용 상태
--
-- 1) 이미 받은 임시 액세서리는 비슷한 새 아이템으로 바꿔 줌
--    빨간 리본 → 나비넥타이, 동그란 안경 → 동그란 안경, 새싹 핀 → 나뭇잎 핀, 분홍 목도리 → 목도리
--    대응하는 새 그림이 없는 것은 등급에 맞는 코인으로 보상 (중복 보상과 같은 값)
--    주황 모자(R) 10, 리본 고양이 귀(SR) 25, 반짝 왕관(SSR) 50
-- 2) 지난 보상 기록(daily_rewards)의 id도 같은 새 아이템으로 바꿔 둠 (바꿀 수 없는 것은 기록 그대로)
-- 3) user_equips: 사용자 · 동물 · 부위마다 착용한 액세서리 하나

INSERT OR IGNORE INTO user_accessories (user_id, accessory_id, acquired_at)
  SELECT user_id,
         CASE accessory_id
           WHEN 'ribbon_red' THEN 'bow_tie'
           WHEN 'glasses_round' THEN 'round_glasses'
           WHEN 'sprout_pin' THEN 'leaf_pin'
           WHEN 'scarf_pink' THEN 'scarf'
         END,
         acquired_at
    FROM user_accessories
   WHERE accessory_id IN ('ribbon_red', 'glasses_round', 'sprout_pin', 'scarf_pink');

UPDATE users SET coins = coins + (
  SELECT COALESCE(SUM(CASE accessory_id WHEN 'cap_orange' THEN 10 WHEN 'ear_ribbon' THEN 25 WHEN 'crown_gold' THEN 50 END), 0)
    FROM user_accessories WHERE user_id = users.id AND accessory_id IN ('cap_orange', 'ear_ribbon', 'crown_gold')
)
WHERE id IN (SELECT user_id FROM user_accessories WHERE accessory_id IN ('cap_orange', 'ear_ribbon', 'crown_gold'));

DELETE FROM user_accessories
 WHERE accessory_id IN ('ribbon_red', 'glasses_round', 'sprout_pin', 'scarf_pink', 'cap_orange', 'ear_ribbon', 'crown_gold');

UPDATE daily_rewards
   SET accessory_id = CASE accessory_id
     WHEN 'ribbon_red' THEN 'bow_tie'
     WHEN 'glasses_round' THEN 'round_glasses'
     WHEN 'sprout_pin' THEN 'leaf_pin'
     WHEN 'scarf_pink' THEN 'scarf'
   END
 WHERE accessory_id IN ('ribbon_red', 'glasses_round', 'sprout_pin', 'scarf_pink');

CREATE TABLE user_equips (
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  animal       TEXT NOT NULL,
  slot         TEXT NOT NULL,
  accessory_id TEXT NOT NULL,
  PRIMARY KEY (user_id, animal, slot)
);
