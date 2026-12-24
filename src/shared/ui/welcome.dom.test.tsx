// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Welcome } from './Welcome'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('shows the date and time of Vietnam and moves on with the minute', () => {
  vi.useFakeTimers({ now: new Date('2026-12-24T16:59:30Z') })
  render(<Welcome hello="Xin chào" name="Bé An" locale="vi-VN" />)
  screen.getByText('23:59')
  screen.getByText('Thứ Năm, 24/12/2026')
  act(() => void vi.advanceTimersByTime(30_000))
  screen.getByText('00:00')
  screen.getByText('Thứ Sáu, 25/12/2026')
})
