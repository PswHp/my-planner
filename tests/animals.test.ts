/** 대표 동물: GET /api/me 의 animal · PATCH /api/me { animal } · 내보내기 */
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { client, expectStatus, request, tokenOf } from './helpers.ts'

const me = client('animals')
const intruder = client('intruder')

const animalOf = async (c = me) => {
  const res = await c.get('/api/me')
  expectStatus(res, 200)
  return (res.body as { animal: string }).animal
}

describe('대표 동물', () => {
  test('처음에는 고양이', async () => {
    assert.equal(await animalOf(), 'cat')
  })

  test('N등급 동물로 바꾸면 저장되고, 다른 사용자에게는 영향 없음', async () => {
    const before = await animalOf(intruder)
    const res = await me.patch('/api/me', { animal: 'penguin' })
    expectStatus(res, 200)
    assert.deepEqual(res.body, { animal: 'penguin' })
    assert.equal(await animalOf(), 'penguin')
    assert.equal(await animalOf(intruder), before)
  })

  test('목록에 없거나 형식이 틀리면 400, 값은 그대로', async () => {
    for (const animal of ['dragon', '', 'PENGUIN', 3, null, undefined]) {
      expectStatus(await me.patch('/api/me', { animal }), 400)
    }
    assert.equal(await animalOf(), 'penguin')
  })

  test('Origin 없이 바꾸기 요청하면 403 (CSRF)', async () => {
    const res = await request('PATCH', '/api/me', { body: { animal: 'fox' }, headers: { cookie: `sid=${tokenOf('animals')}` } })
    expectStatus(res, 403)
    assert.equal(await animalOf(), 'penguin')
  })

  test('내보내기에 대표 동물 포함', async () => {
    const res = await me.get('/api/export')
    expectStatus(res, 200)
    assert.equal((res.body as { animal: string }).animal, 'penguin')
  })
})
