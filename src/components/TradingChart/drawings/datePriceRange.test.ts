import { describe, expect, it } from 'vitest'
import {
  calculateDatePriceRange,
  formatDatePriceRangeLabel,
} from './datePriceRange.js'

const bars = Array.from({ length: 5 }, (_, index) => ({
  time: index * 60_000,
  open: 100,
  high: 110,
  low: 90,
  close: 105,
  volume: 100,
}))

describe('Date and Price Range metrics', () => {
  it('normalizes reversed anchors and reports absolute price/date bounds', () => {
    const metrics = calculateDatePriceRange(
      bars,
      { time: 180_000, price: 95 },
      { time: 60_000, price: 105 },
    )
    expect(metrics).toEqual({
      startTime: 60_000,
      endTime: 180_000,
      lowerPrice: 95,
      upperPrice: 105,
      priceSpan: 10,
      barsCrossed: 2,
    })
    expect(formatDatePriceRangeLabel(metrics)).toBe(
      '1970-01-01 00:01 UTC – 1970-01-01 00:03 UTC · 2 bars · 95.00–105.00 · Δ 10.00',
    )
  })

  it('handles empty bars and times outside loaded data', () => {
    expect(
      calculateDatePriceRange(
        [],
        { time: 100, price: 12 },
        { time: 200, price: 8 },
      ).barsCrossed,
    ).toBe(0)
    expect(
      calculateDatePriceRange(
        bars,
        { time: -60_000, price: 12 },
        { time: 300_000, price: 8 },
      ).barsCrossed,
    ).toBe(bars.length - 1)
  })

  it('reports a zero span for equal prices and dates', () => {
    expect(
      calculateDatePriceRange(
        bars,
        { time: 60_000, price: 10 },
        { time: 60_000, price: 10 },
      ),
    ).toMatchObject({ priceSpan: 0, barsCrossed: 0 })
  })
})
