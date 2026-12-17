import { describe, expect, it } from 'vitest'
import type { Bar } from './model.js'
import { priceStep, priceTicks, scaleTicks, timeTicks } from './ticks.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from './scale.js'

const HOUR = 3_600_000
const DAY = 86_400_000

const hourlyBars = (count: number, startTime: number): Bar[] =>
  Array.from({ length: count }, (_, i) => ({
    time: startTime + i * HOUR,
    open: 10,
    high: 11,
    low: 9,
    close: 10,
    volume: 1,
  }))

const dailyBars = (count: number, startTime: number): Bar[] =>
  Array.from({ length: count }, (_, i) => ({
    time: startTime + i * DAY,
    open: 10,
    high: 11,
    low: 9,
    close: 10,
    volume: 1,
  }))

describe('priceStep / priceTicks', () => {
  it('picks a step that divides the range nicely', () => {
    expect(priceStep(0, 100, 12)).toBe(10)
    expect(priceStep(0, 100, 4)).toBe(25)
  })

  it('labels every step and majors every fifth', () => {
    const ticks = priceTicks(0, 100, 12)
    expect(ticks.map((t) => t.value)).toEqual([
      0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
    ])
    expect(ticks.filter((t) => t.major).map((t) => t.value)).toEqual([
      0, 50, 100,
    ])
  })

  it('handles fractional ranges', () => {
    const ticks = priceTicks(0.2, 1, 8)
    expect(ticks[0].value).toBe(0.2)
    expect(ticks[ticks.length - 1].value).toBe(1)
  })

  it('returns nothing for degenerate ranges', () => {
    expect(priceTicks(5, 5, 10)).toEqual([])
  })
})

describe('scaleTicks', () => {
  it('maps round relative levels back to prices', () => {
    const scale = createPriceScale({ min: 80, max: 100 }, 80, 600, {
      ...DEFAULT_PRICE_SCALE,
      mode: 'percent',
    })!
    expect(scaleTicks(scale, 5).map((t) => t.value)).toEqual([
      80, 84, 88, 92, 96, 100,
    ])
  })
  it('labels decades with readable spacing and fills narrow log windows', () => {
    const state = { ...DEFAULT_PRICE_SCALE, mode: 'log' } as const
    const scale = createPriceScale({ min: 10, max: 1000 }, 10, 600, state)!
    const ticks = scaleTicks(scale, 10)
    expect(ticks.map((t) => t.value)).toEqual([10, 20, 50, 100, 200, 500, 1000])
    for (let i = 1; i < ticks.length; i++)
      expect(
        scale.toY(ticks[i - 1].value) - scale.toY(ticks[i].value),
      ).toBeGreaterThan(30)
    const narrow = createPriceScale({ min: 101, max: 102 }, 101, 600, state)!
    expect(scaleTicks(narrow, 10).length).toBeGreaterThan(5)
  })
})

describe('timeTicks', () => {
  it('formats intraday steps as HH:mm', () => {
    // 2026-01-02 10:00 UTC, twelve hourly bars.
    const bars = hourlyBars(12, Date.UTC(2026, 0, 2, 10))
    const ticks = timeTicks(bars, 0, 11, 6)
    expect(ticks.map((t) => t.label)).toEqual([
      '10:00',
      '12:00',
      '14:00',
      '16:00',
      '18:00',
      '20:00',
    ])
    expect(ticks.every((t) => !t.major)).toBe(true)
    expect(ticks.map((t) => t.index)).toEqual([0, 2, 4, 6, 8, 10])
  })

  it('labels day numbers with month names at boundaries', () => {
    // 2026-01-25 to 2026-02-08, daily bars.
    const bars = dailyBars(15, Date.UTC(2026, 0, 25))
    const ticks = timeTicks(bars, 0, 14, 10)
    const monthTick = ticks.find((t) => t.major)
    expect(monthTick?.label).toBe('Feb')
    expect(monthTick?.index).toBe(7)
    expect(ticks.some((t) => !t.major && /^\d+$/.test(t.label))).toBe(true)
  })

  it('labels month names only for long spans', () => {
    // 2026-01-01 to 2026-09-30, daily bars.
    const bars = dailyBars(273, Date.UTC(2026, 0, 1))
    const ticks = timeTicks(bars, 0, 272, 20)
    expect(ticks.every((t) => t.major)).toBe(true)
    expect(ticks.map((t) => t.label)).toEqual([
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
    ])
  })

  it('labels the year instead of the month on year boundaries', () => {
    // 2026-11-15 to 2027-02-15, daily bars.
    const bars = dailyBars(93, Date.UTC(2026, 10, 15))
    const ticks = timeTicks(bars, 0, 92, 20)
    expect(ticks.filter((t) => t.major).map((t) => t.label)).toEqual([
      'Dec',
      '2027',
      'Feb',
    ])
    expect(ticks.some((t) => !t.major && /^\d+$/.test(t.label))).toBe(true)
  })

  it('labels intraday ticks in a display timezone', () => {
    const bars = hourlyBars(12, Date.UTC(2026, 0, 2, 10))
    expect(
      timeTicks(bars, 0, 11, 6, 'America/New_York').map((tick) => tick.label),
    ).toEqual(['05:00', '07:00', '09:00', '11:00', '13:00', '15:00'])
  })

  it('detects month boundaries in the display timezone', () => {
    const bars = dailyBars(15, Date.UTC(2026, 0, 31, 10))
    const ticks = timeTicks(bars, 0, 14, 10, 'America/Los_Angeles')
    expect(ticks.find((tick) => tick.major)?.label).toBe('Feb')
    expect(ticks.find((tick) => tick.major)?.index).toBe(1)
  })

  it('disambiguates repeated wall-clock ticks during a DST fallback', () => {
    const bars = hourlyBars(6, Date.UTC(2026, 10, 1, 4))
    const ticks = timeTicks(bars, 0, 5, 8, 'America/New_York')
    expect(ticks.map((tick) => tick.label)).toContain('01:00 GMT-4')
    expect(ticks.map((tick) => tick.label)).toContain('01:00 GMT-5')
  })
})
