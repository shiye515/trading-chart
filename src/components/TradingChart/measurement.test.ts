import { describe, expect, it } from 'vitest'
import type { Bar } from './model.js'
import {
  formatElapsedTime,
  formatMeasurementLabel,
  measureRange,
} from './measurement.js'

const bars: Bar[] = [0, 1, 3, 4].map((minute) => ({
  time: minute * 60_000,
  open: 100,
  high: 101,
  low: 99,
  close: 100,
  volume: 10,
}))

describe('measureRange', () => {
  it('calculates signed price, percent, bar distance, elapsed time and ticks', () => {
    const metrics = measureRange(
      bars,
      { time: 0, price: 100 },
      { time: 3 * 60_000, price: 110 },
      0.1,
    )
    expect(metrics).toEqual({
      priceChange: 10,
      percentChange: 10,
      barCount: 2,
      elapsedMs: 180_000,
      tickCount: 100,
    })
    expect(formatMeasurementLabel(metrics)).toBe(
      '+10.00 (+10.00%) · +100.00 ticks · 2 bars · 3m',
    )
  })

  it('keeps reverse measurements negative and picks the nearer bar for gaps', () => {
    const metrics = measureRange(
      bars,
      { time: 4 * 60_000, price: 110 },
      { time: 2 * 60_000, price: 100 },
    )
    expect(metrics.priceChange).toBe(-10)
    expect(metrics.percentChange).toBeCloseTo(-100 / 11)
    expect(metrics.barCount).toBe(2)
    expect(metrics.elapsedMs).toBe(120_000)
    expect(metrics.tickCount).toBeNull()
  })

  it('omits percent at a nonpositive base and handles empty bar data', () => {
    const metrics = measureRange(
      [],
      { time: 0, price: 0 },
      { time: 30_000, price: -2 },
      0,
    )
    expect(metrics).toEqual({
      priceChange: -2,
      percentChange: null,
      barCount: 0,
      elapsedMs: 30_000,
      tickCount: null,
    })
    expect(formatMeasurementLabel(metrics)).toBe('−2.00 · 0 bars · 0m')
  })

  it('formats elapsed spans from minutes through days', () => {
    expect(formatElapsedTime(0)).toBe('0m')
    expect(formatElapsedTime(65 * 60_000)).toBe('1h 5m')
    expect(formatElapsedTime(1505 * 60_000)).toBe('1d 1h 5m')
  })
})
