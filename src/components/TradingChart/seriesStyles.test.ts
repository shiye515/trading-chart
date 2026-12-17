import { expect, it } from 'vitest'
import { CHART_STYLES, heikinAshi, priceRangeForStyle } from './seriesStyles.js'

const bars = [
  { time: 1, open: 10, high: 16, low: 8, close: 14, volume: 50 },
  { time: 2, open: 15, high: 18, low: 13, close: 16, volume: 90 },
  { time: 3, open: 8, high: 10, low: 6, close: 8, volume: 20 },
]

it('orders every chart style once', () => {
  expect(CHART_STYLES.map(({ id }) => id)).toEqual([
    'bars',
    'candles',
    'hollowCandles',
    'hlcBars',
    'line',
    'lineWithMarkers',
    'stepLine',
    'area',
    'hlcArea',
    'baseline',
    'columns',
    'highLow',
    'heikinAshi',
  ])
})

it('preserves time and volume while recursively deriving all four prices', () => {
  const frozen = Object.freeze(bars.map((bar) => Object.freeze({ ...bar })))
  expect(heikinAshi(frozen)).toEqual([
    { ...bars[0], open: 12, close: 12 },
    { ...bars[1], open: 12, low: 12, close: 15.5 },
    { ...bars[2], open: 13.75, high: 13.75 },
  ])
  expect(heikinAshi([])).toEqual([])
})

it.each(CHART_STYLES)('scales $id to its visible prices', ({ id }) => {
  const full = [
    'bars',
    'candles',
    'hollowCandles',
    'hlcBars',
    'hlcArea',
    'highLow',
    'heikinAshi',
  ].includes(id)
  expect(priceRangeForStyle(bars, id)).toEqual(
    full ? { min: 6, max: 18 } : { min: 8, max: 16 },
  )
  expect(priceRangeForStyle([], id)).toBeNull()
})
