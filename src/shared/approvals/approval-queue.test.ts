import { expect, test, vi } from 'vitest'
import { AppError } from '../errors/app-error'
import { createApprovalQueue } from './approval-queue'

const now = () => Promise.resolve()
const ids = (count: number) =>
  Array.from({ length: count }, (_, index) => `i${index}`)
const settled = (queue: ReturnType<typeof createApprovalQueue>) =>
  vi.waitFor(() => expect(queue.read('question').running).toBe(false))
const state = (queue: ReturnType<typeof createApprovalQueue>) => {
  const { finished, total, failed, done } = queue.read('question')
  return { finished, total, failed, done: done.size }
}

test('counts only what the server has confirmed', async () => {
  const queue = createApprovalQueue(now)
  const answers: (() => void)[] = []
  const send = vi.fn(
    () => new Promise<void>((resolve) => void answers.push(resolve)),
  )
  queue.approve('question', ids(23), send, { size: 4 })
  // A few groups at a time, and nothing counts before its answer.
  expect(send).toHaveBeenCalledTimes(4)
  expect(state(queue)).toEqual({ finished: 0, total: 23, failed: 0, done: 0 })
  expect(queue.read('question').sent.size).toBe(23)
  answers[0]!()
  await vi.waitFor(() => expect(queue.read('question').finished).toBe(4))
  while (queue.read('question').running) {
    answers.forEach((answer) => answer())
    await now()
  }
  expect(state(queue)).toEqual({ finished: 23, total: 23, failed: 0, done: 23 })
})

test('one refused item does not hold back the others and can be tried again', async () => {
  const queue = createApprovalQueue(now)
  let broken = true
  const send = vi.fn(async (group: string[]) => {
    if (broken && group.includes('i5')) throw new AppError('conflict', 'x')
  })
  queue.approve('question', ids(9), send, { size: 3 })
  await settled(queue)
  expect(state(queue)).toEqual({ finished: 8, total: 9, failed: 1, done: 8 })
  expect(queue.read('question').sent.has('i5')).toBe(false)
  broken = false
  send.mockClear()
  queue.retry('question')
  await settled(queue)
  expect(send.mock.calls.map(([group]) => group)).toEqual([['i5']])
  expect(state(queue)).toEqual({ finished: 1, total: 1, failed: 0, done: 9 })
})

test('an unknown outcome is asked again with the same key, then given back', async () => {
  const queue = createApprovalQueue(now)
  const keys: string[] = []
  const send = vi.fn(async (_: string[], key: string) => {
    keys.push(key)
    throw new AppError('retryable-dependency', 'x')
  })
  queue.approve('question', ids(2), send, { size: 2 })
  await settled(queue)
  expect(keys).toHaveLength(3)
  queue.retry('question')
  await settled(queue)
  expect(new Set(keys).size).toBe(1)
  expect(state(queue)).toEqual({ finished: 0, total: 2, failed: 2, done: 0 })
})

test('stops at once when the session has ended', async () => {
  const queue = createApprovalQueue(now)
  const send = vi.fn(async () => {
    throw new AppError('unauthenticated', 'x')
  })
  queue.approve('question', ids(40), send, { size: 1 })
  await settled(queue)
  expect(send).toHaveBeenCalledTimes(4)
  expect(state(queue)).toEqual({ finished: 0, total: 40, failed: 40, done: 0 })
})

test('more work joins the running count and nothing is sent twice', async () => {
  const queue = createApprovalQueue(now)
  const send = vi.fn(now)
  queue.approve('question', ['a', 'b'], send, { size: 1 })
  queue.approve('question', ['b', 'c'], send, { size: 1, quiet: true })
  expect(queue.read('question')).toMatchObject({ total: 3, quiet: false })
  await settled(queue)
  expect(send).toHaveBeenCalledTimes(3)
  expect(state(queue)).toEqual({ finished: 3, total: 3, failed: 0, done: 3 })
})
