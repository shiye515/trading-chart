import { expect, it } from 'vitest'
import {
  CHART_STYLES,
  heikinAshi,
  kagiBars,
  kagiPath,
  lineBreak,
  normalizeRangeBarSizePercent,
  normalizePointAndFigureBoxSizePercent,
  normalizePointAndFigureReversalBoxes,
  normalizeKagiReversalPercent,
  priceRangeForStyle,
  pointAndFigureSeries,
  rangeBars,
  renko,
} from './seriesStyles.js'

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
    'lineBreak',
    'renko',
    'kagi',
    'pointAndFigure',
    'range',
  ])
})

it('normalizes the Kagi reversal percentage', () => {
  expect(normalizeKagiReversalPercent()).toBe(1)
  expect(normalizeKagiReversalPercent(1.5)).toBe(1.5)
  expect(normalizeKagiReversalPercent(0)).toBe(1)
  expect(normalizeKagiReversalPercent(50.1)).toBe(1)
  expect(normalizeKagiReversalPercent(Number.NaN)).toBe(1)
})

it('builds Kagi source-close steps and changes Yang/Yin width at prior swing breaks', () => {
  const closes = [100, 102, 103, 102.5, 101.9, 100, 103.1, 99]
  const source = closes.map((close, sourceIndex) => ({
    time: sourceIndex + 1,
    open: close - 0.5,
    high: close + 1,
    low: close - 1,
    close,
    volume: 10,
  }))
  const points = kagiPath(source, 1)

  expect(points.map((point) => point.price)).toEqual([
    100, 102, 103, 103, 101.9, 100, 103.1, 99,
  ])
  expect(points.map((point) => point.direction)).toEqual([
    0, 1, 1, 1, -1, -1, 1, -1,
  ])
  expect(points.map((point) => point.weight)).toEqual([
    'thin',
    'thin',
    'thin',
    'thin',
    'thin',
    'thin',
    'thick',
    'thin',
  ])
  expect(points.map((point) => point.sourceIndex)).toEqual(
    source.map((_, index) => index),
  )
  expect(source.map((bar) => bar.close)).toEqual(closes)
})

it('ignores invalid source closes without changing the active Kagi swing', () => {
  const source = [100, 103, Number.NaN, 101.97].map((close, sourceIndex) => ({
    time: sourceIndex + 1,
    open: 100,
    high: 103,
    low: 99,
    close,
    volume: 1,
  }))
  const points = kagiPath(source, 1)

  expect(points.map((point) => point.sourceIndex)).toEqual([0, 1, 3])
  expect(points.map((point) => point.price)).toEqual([100, 103, 101.97])
  expect(points.at(-1)?.direction).toBe(-1)
})

it('keeps Kagi display values aligned to source times and volumes', () => {
  const source = [100, 103, 101.9, 100].map((close, sourceIndex) => ({
    time: sourceIndex + 1,
    open: close - 0.5,
    high: close + 1,
    low: close - 1,
    close,
    volume: sourceIndex + 10,
  }))
  const sourceSnapshot = source.map((bar) => ({ ...bar }))
  const points = kagiPath(source, 1)
  const displayBars = kagiBars(source, points)

  expect(displayBars.map((bar) => bar.time)).toEqual(
    source.map((bar) => bar.time),
  )
  expect(displayBars.map((bar) => bar.close)).toEqual(
    points.map((point) => point.price),
  )
  expect(displayBars.map((bar) => bar.volume)).toEqual(
    source.map((bar) => bar.volume),
  )
  expect(source).toEqual(sourceSnapshot)
})

it('normalizes Point & Figure box-size and reversal options', () => {
  expect(normalizePointAndFigureBoxSizePercent()).toBe(1)
  expect(normalizePointAndFigureBoxSizePercent(2.5)).toBe(2.5)
  expect(normalizePointAndFigureBoxSizePercent(0)).toBe(1)
  expect(normalizePointAndFigureBoxSizePercent(Number.POSITIVE_INFINITY)).toBe(
    1,
  )
  expect(normalizePointAndFigureReversalBoxes()).toBe(3)
  expect(normalizePointAndFigureReversalBoxes(2)).toBe(2)
  expect(normalizePointAndFigureReversalBoxes(1)).toBe(3)
  expect(normalizePointAndFigureReversalBoxes(3.5)).toBe(3)
})

it('creates X/O columns with fixed boxes, three-box reversals and unique source volume', () => {
  const closes = [100, 101, 103, 102.5, 100, 98, 101]
  const source = closes.map((close, index) => ({
    time: index + 1,
    open: close,
    high: close + 1,
    low: close - 1,
    close,
    volume: index + 1,
  }))
  const result = pointAndFigureSeries(source, 1, 3)

  expect(result.anchor).toBe(100)
  expect(result.boxSize).toBe(1)
  expect(result.columns).toEqual([
    { direction: 'X', startLevel: 1, endLevel: 3, sourceTime: 3, volume: 10 },
    { direction: 'O', startLevel: 2, endLevel: -2, sourceTime: 6, volume: 11 },
    { direction: 'X', startLevel: -1, endLevel: 1, sourceTime: 7, volume: 7 },
  ])
  expect(result.bars.map((bar) => bar.close)).toEqual([103, 98, 101])
  expect(
    result.columns.reduce((total, column) => total + column.volume, 0),
  ).toBe(source.reduce((total, bar) => total + bar.volume, 0))
})

it('uses a custom reversal count and returns no columns for a zero box size', () => {
  const source = [100, 103, 101].map((close, index) => ({
    time: index + 1,
    open: close,
    high: close,
    low: close,
    close,
    volume: 1,
  }))
  const custom = pointAndFigureSeries(source, 1, 2)
  expect(custom.columns).toEqual([
    { direction: 'X', startLevel: 1, endLevel: 3, sourceTime: 2, volume: 2 },
    { direction: 'O', startLevel: 2, endLevel: 1, sourceTime: 3, volume: 1 },
  ])
  const zero = pointAndFigureSeries(source.map((bar) => ({ ...bar, close: 0 })))
  expect(zero.boxSize).toBeNull()
  expect(zero.columns).toEqual([])
  expect(zero.bars).toEqual([])
})

it('normalizes the Range bar size percentage', () => {
  expect(normalizeRangeBarSizePercent()).toBe(1)
  expect(normalizeRangeBarSizePercent(2.5)).toBe(2.5)
  expect(normalizeRangeBarSizePercent(0)).toBe(1)
  expect(normalizeRangeBarSizePercent(50.1)).toBe(1)
  expect(normalizeRangeBarSizePercent(Number.NaN)).toBe(1)
})

it('creates one Range bar per full span and conserves source volume', () => {
  const closes = [100, 101, 103, 99, 100]
  const source = closes.map((close, index) => ({
    time: index + 1,
    open: close,
    high: close + 1,
    low: close - 1,
    close,
    volume: index + 1,
  }))
  const snapshot = source.map((bar) => ({ ...bar }))
  const output = rangeBars(source)

  expect(output.map((bar) => bar.close)).toEqual([
    101, 102, 103, 102, 101, 100, 99, 100,
  ])
  expect(output.map((bar) => bar.time)).toEqual([
    2, 2.5, 3, 3.25, 3.5, 3.75, 4, 5,
  ])
  expect(output.every((bar) => bar.high - bar.low === 1)).toBe(true)
  expect(output.reduce((total, bar) => total + bar.volume, 0)).toBe(
    source.reduce((total, bar) => total + bar.volume, 0),
  )
  expect(source).toEqual(snapshot)
})

it('uses a custom Range span and skips zero or incomplete ranges', () => {
  const source = [100, 105, 100].map((close, index) => ({
    time: index + 1,
    open: close,
    high: close,
    low: close,
    close,
    volume: 1,
  }))
  const custom = rangeBars(source, 2.5)
  expect(custom.map((bar) => [bar.open, bar.close])).toEqual([
    [100, 102.5],
    [102.5, 105],
    [105, 102.5],
    [102.5, 100],
  ])
  expect(rangeBars(source.map((bar) => ({ ...bar, close: 0 })))).toEqual([])
  expect(rangeBars(source.slice(0, 1))).toEqual([])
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

it('builds three-line-break continuations and strict reversal lines', () => {
  const source = [10, 11, 12, 13, 12.5, 11, 10].map((close, index) => ({
    time: index + 1,
    open: close,
    high: close + 1,
    low: close - 1,
    close,
    volume: index + 1,
  }))
  const result = lineBreak(source)
  expect(result).toHaveLength(source.length)
  expect(result.map((bar) => bar.time)).toEqual(source.map((bar) => bar.time))
  expect(result[1]).toMatchObject({
    open: 10,
    close: 11,
    high: 11,
    low: 10,
    volume: 2,
  })
  expect(result[2]).toMatchObject({ open: 11, close: 12, volume: 3 })
  expect(result[3]).toMatchObject({ open: 12, close: 13, volume: 4 })
  expect(result[4]).toMatchObject({
    open: 13,
    high: 13,
    low: 13,
    close: 13,
    volume: 0,
  })
  expect(result[5]).toMatchObject({
    open: 13,
    high: 13,
    low: 13,
    close: 13,
    volume: 0,
  })
  expect(result[6]).toMatchObject({
    open: 13,
    close: 10,
    high: 13,
    low: 10,
    volume: 18,
  })
  expect(source[3]).toEqual({
    time: 4,
    open: 13,
    high: 14,
    low: 12,
    close: 13,
    volume: 4,
  })
})

it('keeps flat and invalid source slots invisible until a line is generated', () => {
  const source = [
    { ...bars[0]!, open: 10, high: 10, low: 10, close: 10, volume: 1 },
    { ...bars[1]!, open: 10, high: 10, low: 10, close: 10, volume: 0 },
    { ...bars[2]!, open: Number.NaN, close: 12, volume: 2 },
    { ...bars[2]!, time: 4, open: 10, high: 11, low: 10, close: 11, volume: 3 },
  ]
  const result = lineBreak(source)
  expect(result).toHaveLength(4)
  expect(result[1]).toMatchObject({
    open: 10,
    high: 10,
    low: 10,
    close: 10,
    volume: 0,
  })
  expect(result[2]).toMatchObject({
    open: 10,
    high: 10,
    low: 10,
    close: 10,
    volume: 0,
  })
  expect(result[3]).toMatchObject({ open: 10, close: 11, volume: 3 })
})

it('builds ATR-sized Renko continuation bricks from the source close', () => {
  const source = [
    { time: 1, open: 9, high: 11, low: 9, close: 10, volume: 1 },
    { time: 2, open: 10, high: 12, low: 10, close: 12, volume: 2 },
    { time: 3, open: 12, high: 14, low: 12, close: 14, volume: 3 },
  ]
  expect(renko(source)).toEqual([
    { time: 2, open: 10, high: 12, low: 10, close: 12, volume: 3 },
    { time: 3, open: 12, high: 14, low: 12, close: 14, volume: 3 },
  ])
  expect(source[0]).toEqual({
    time: 1,
    open: 9,
    high: 11,
    low: 9,
    close: 10,
    volume: 1,
  })
})

it('requires a two-box reversal and assigns multiple bricks unique source times', () => {
  const source = [
    { time: 1_000, open: 9, high: 11, low: 9, close: 10, volume: 1 },
    { time: 1_500, open: 10, high: 10, low: 10, close: 10, volume: 5 },
    { time: 2_000, open: 10, high: 12, low: 10, close: 12, volume: 2 },
    { time: 3_000, open: 12, high: 14, low: 12, close: 14, volume: 3 },
    { time: 4_000, open: 10, high: 12, low: 10, close: 10, volume: 4 },
    { time: 5_000, open: 4, high: 6, low: 4, close: 4, volume: 5 },
  ]
  const result = renko(source, 2)
  expect(result).toHaveLength(6)
  expect(result.slice(0, 3)).toEqual([
    { time: 2_000, open: 10, high: 12, low: 10, close: 12, volume: 8 },
    { time: 3_000, open: 12, high: 14, low: 12, close: 14, volume: 3 },
    { time: 4_000, open: 12, high: 12, low: 10, close: 10, volume: 4 },
  ])
  expect(result.slice(3).map(({ open, close }) => ({ open, close }))).toEqual([
    { open: 10, close: 8 },
    { open: 8, close: 6 },
    { open: 6, close: 4 },
  ])
  expect(result.slice(3).map(({ time }) => time)).toEqual([
    4_000 + 1_000 / 3,
    4_000 + (1_000 * 2) / 3,
    5_000,
  ])
  expect(result.slice(3).reduce((sum, bar) => sum + bar.volume, 0)).toBeCloseTo(
    5,
  )
  expect(result.map(({ time }) => time)).toEqual(
    [...result.map(({ time }) => time)].sort((a, b) => a - b),
  )
  expect(new Set(result.map(({ time }) => time)).size).toBe(result.length)
})

it('keeps raw histories with no positive box range from creating invalid bricks', () => {
  const flat = [
    { time: 1, open: 10, high: 10, low: 10, close: 10, volume: 5 },
    { time: 2, open: 10, high: 10, low: 10, close: 10, volume: 7 },
  ]
  expect(renko(flat)).toEqual([])
  expect(renko(bars, Number.POSITIVE_INFINITY)).toEqual([])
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
    'lineBreak',
    'renko',
    'pointAndFigure',
    'range',
  ].includes(id)
  expect(priceRangeForStyle(bars, id)).toEqual(
    full ? { min: 6, max: 18 } : { min: 8, max: 16 },
  )
  expect(priceRangeForStyle([], id)).toBeNull()
})
