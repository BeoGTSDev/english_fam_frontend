// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cycleTheme, startTheme, useTheme } from './theme-store'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const Shown = () => <p>{useTheme()}</p>

it('changes by itself with the time, also after a theme was picked by hand', () => {
  vi.setSystemTime(new Date(2026, 11, 24, 15, 58))
  startTheme()
  render(<Shown />)
  expect(screen.getByText('ocean')).toBeDefined()
  expect(document.documentElement.dataset.theme).toBe('ocean')

  act(() => cycleTheme())
  act(() => cycleTheme())
  expect(screen.getByText('night')).toBeDefined()
  act(() => vi.advanceTimersByTime(60_000))
  expect(screen.getByText('night')).toBeDefined()

  act(() => vi.advanceTimersByTime(120_000))
  expect(screen.getByText('sunset')).toBeDefined()
  expect(document.documentElement.dataset.theme).toBe('sunset')
})
