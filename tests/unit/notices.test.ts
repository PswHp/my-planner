/** 상단 알림을 다시 불러올 요청인지 (src/lib/notices.ts affectsNotices) — 페이지 이동(GET)에서는 부르지 않음 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { affectsNotices } from '../../src/lib/notices.ts'

describe('알림 갱신 대상 요청', () => {
  test('일정 · 할 일 · 타임 블록의 생성 · 수정 · 삭제 · 반복 변경, 접속 보상 받기는 갱신', () => {
    for (const [method, path] of [
      ['POST', '/events'],
      ['PATCH', '/events/abc'],
      ['DELETE', '/events/abc'],
      ['POST', '/events/series'],
      ['PATCH', '/events/series/s1'],
      ['DELETE', '/events/series/s1'],
      ['POST', '/tasks'],
      ['PATCH', '/tasks/t1'], // 완료 · 되돌리기도 PATCH
      ['DELETE', '/tasks/t1'],
      ['POST', '/tasks/series'],
      ['PATCH', '/tasks/series/s1'],
      ['DELETE', '/tasks/series/s1'],
      ['POST', '/blocks'], // 일정과 연결된 블록은 일정도 함께 바뀜
      ['PATCH', '/blocks/b1'],
      ['DELETE', '/blocks/series/s1'],
      ['POST', '/rewards/daily'],
    ])
      assert.equal(affectsNotices(method, path), true, `${method} ${path}`)
  })

  test('조회(페이지 이동)와 알림과 무관한 변경은 갱신하지 않음', () => {
    for (const [method, path] of [
      ['GET', '/events?from=2026-12-01&to=2026-12-31'],
      ['GET', '/tasks'],
      ['GET', '/notices'],
      ['GET', '/me'],
      ['POST', '/rewards/box'],
      ['POST', '/shop/draw'],
      ['PUT', '/equips'],
      ['PATCH', '/me'],
      ['POST', '/shelter/donate'],
      ['POST', '/tasksomething'],
    ])
      assert.equal(affectsNotices(method, path), false, `${method} ${path}`)
  })
})
