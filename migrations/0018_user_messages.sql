-- 운영자가 보내는 알림 (상단 바 알림에 created_at부터 14일 동안 보임)
-- 사용자별로 한 줄씩 넣습니다. 보낸 뒤에 가입한 사용자에게는 보이지 않습니다.
-- 읽음 상태는 다른 알림처럼 브라우저에 저장합니다 (id: 'message:<id>').
CREATE TABLE user_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_user_messages_user ON user_messages(user_id, created_at);
