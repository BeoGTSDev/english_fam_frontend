// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Launch } from './Launch'

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
})
afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

it('leaves by itself and is not shown again after a reload', async () => {
  const first = render(<Launch />)
  expect(first.container.childElementCount).toBe(1)
  await pass(500)
  await pass(750)
  expect(first.container.childElementCount).toBe(0)
  first.unmount()
  expect(render(<Launch />).container.childElementCount).toBe(0)
})
it('stays with the words for as long as something is waited for', async () => {
  const { container, rerender } = render(<Launch waiting="Opening" />)
  await pass(5000)
  expect(screen.getByText('Opening')).toBeDefined()
  rerender(<Launch />)
  await pass(750)
  expect(container.childElementCount).toBe(0)
})
it('moves nothing when the device asks for less motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  expect(render(<Launch />).container.childElementCount).toBe(0)
})
