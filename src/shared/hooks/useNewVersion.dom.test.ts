// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useNewVersion } from './useNewVersion'

const page = (name: string) =>
  `<script type="module" crossorigin src="/assets/${name}.js"></script>`
const later = () => act(() => vi.advanceTimersByTimeAsync(5 * 60_000))

beforeEach(() => {
  vi.useFakeTimers()
  document.head.innerHTML = page('index-old')
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.head.innerHTML = ''
})

it('says so once the site was built again, and only then', async () => {
  const answer = vi.fn(async () => new Response(page('index-old')))
  vi.stubGlobal('fetch', answer)
  const { result } = renderHook(() => useNewVersion())
  await later()
  expect(result.current).toBe(false)
  answer.mockResolvedValueOnce(new Response('Sign in to this network'))
  await later()
  expect(result.current).toBe(false)
  answer.mockRejectedValueOnce(new Error('offline'))
  await later()
  expect(result.current).toBe(false)
  answer.mockResolvedValueOnce(new Response(page('index-new')))
  await later()
  expect(result.current).toBe(true)
  expect(answer).toHaveBeenCalledTimes(4)
})
