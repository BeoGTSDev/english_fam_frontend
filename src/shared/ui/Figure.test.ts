import { expect, it } from 'vitest'
import { figureOf, scaleOf } from './Figure'

it('reads a table and a chart, and refuses anything else', () => {
  expect(figureOf(undefined)).toBeNull()
  expect(
    figureOf({ type: 'table', title: 'Travel', rows: [['Year'], ['2010']] }),
  ).toEqual({ title: 'Travel', rows: [['Year'], ['2010']] })
  const chart = { type: 'chart', title: 'T', unit: '%', labels: ['a'] }
  const series = [{ name: 'Bus', values: [4] }]
  expect(figureOf({ ...chart, shape: 'pie', series })).toMatchObject({ series })
  expect(() => figureOf({ ...chart, shape: 'map', series })).toThrow()
})
it('draws even steps that hold every value', () => {
  expect(scaleOf([52, 6])).toEqual([0, 20, 40, 60])
  expect(scaleOf([0.3])).toEqual([0, 0.1, 0.2, 0.3])
  expect(scaleOf([-4, 10])).toEqual([-5, 0, 5, 10])
  expect(scaleOf([0]).length).toBeGreaterThan(1)
})
