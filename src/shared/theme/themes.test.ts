import { expect, it } from 'vitest'
import { getNextTheme, themeAt, themes } from './themes'

it('cycles through every approved theme', () => {
  expect(themes.map(getNextTheme)).toEqual([
    'sunset',
    'night',
    'sunrise',
    'ocean',
  ])
})

it('follows the hours of the day', () => {
  const at = (hour: number, minute = 0) =>
    themeAt(new Date(2026, 11, 24, hour, minute))
  expect([at(4, 59), at(5), at(8, 59)]).toEqual(['night', 'sunrise', 'sunrise'])
  expect([at(9), at(15, 59)]).toEqual(['ocean', 'ocean'])
  expect([at(16), at(18, 59)]).toEqual(['sunset', 'sunset'])
  expect([at(19), at(0)]).toEqual(['night', 'night'])
})
