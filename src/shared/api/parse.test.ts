import { expect, it } from 'vitest'
import { readAll } from './parse'

it('reads a list of more than two thousand items to its end', async () => {
  let page = 0
  const get = async () => {
    page += 1
    return {
      data: Array(100).fill('question'),
      meta: { next_cursor: page < 25 ? `after-${page}` : null },
    }
  }
  expect(await readAll(get, 'admin/questions', String)).toHaveLength(2500)
})
