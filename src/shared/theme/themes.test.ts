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
  expect([at(4, 59), at(5), at(10, 59)]).toEqual([
    'night',
    'sunrise',
    'sunrise',
  ])
  expect([at(11), at(14, 59)]).toEqual(['ocean', 'ocean'])
  expect([at(15), at(17, 59)]).toEqual(['sunset', 'sunset'])
  expect([at(18), at(0)]).toEqual(['night', 'night'])
})
