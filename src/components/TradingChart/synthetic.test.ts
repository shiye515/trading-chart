import { describe, expect, it } from 'vitest'
import { INTERVALS, addIntervals, intervalDurationMs } from './intervals.js'
import {
  SYNTHETIC_END_TIME,
  createSyntheticBars,
  syntheticBarCount,
} from './synthetic.js'

const HOUR = 3_600_000
const DAY = 24 * HOUR
const TWENTY_YEARS = 20 * 365.25 * DAY

describe('createSyntheticBars', () => {
  it('is deterministic across calls', () => {
    expect(createSyntheticBars('1h')).toEqual(createSyntheticBars('1h'))
  })

  it('gives every interval its own series', () => {
    expect(createSyntheticBars('1h')[0].close).not.toBe(
      createSyntheticBars('30m')[0].close,
    )
    expect(createSyntheticBars('1h')[5].close).not.toBe(
      createSyntheticBars('2h')[5].close,
    )
  })

  it('generates 6000 hourly bars an hour apart', () => {
    const bars = createSyntheticBars('1h')
    expect(bars).toHaveLength(6000)
    expect(bars).toHaveLength(syntheticBarCount('1h'))
    for (let i = 1; i < bars.length; i += 1) {
      expect(bars[i].time - bars[i - 1].time).toBe(HOUR)
    }
  })

  it('ends every series at the same time and stays within twenty years', () => {
    for (const interval of INTERVALS) {
      const bars = createSyntheticBars(interval)
      expect(bars).toHaveLength(syntheticBarCount(interval))
      expect(bars.length).toBeLessThanOrEqual(6000)
      expect(bars.at(-1)?.time).toBe(SYNTHETIC_END_TIME)
      expect(
        bars.every(
          (bar, i) =>
            i === 0 || bar.time === addIntervals(bars[i - 1].time, interval, 1),
        ),
      ).toBe(true)
      const span = SYNTHETIC_END_TIME - (bars[0]?.time ?? 0)
      expect(span).toBeLessThanOrEqual(TWENTY_YEARS)
      // Series shorter than the cap reach the full twenty years back.
      if (bars.length < 6000) {
        expect(span).toBeGreaterThan(
          TWENTY_YEARS - 2 * intervalDurationMs(interval),
        )
      }
    }
  })

  it('gives the shortest and the longest intervals their lengths', () => {
    expect(createSyntheticBars('1m')).toHaveLength(6000)
    expect(createSyntheticBars('12M')).toHaveLength(20)
    expect(createSyntheticBars('1W')).toHaveLength(1043)
  })

  it('walks month intervals by calendar months', () => {
    const monthCounts = { '1M': 1, '3M': 3, '6M': 6, '12M': 12 } as const
    for (const interval of ['1M', '3M', '6M', '12M'] as const) {
      const bars = createSyntheticBars(interval)
      for (let i = 1; i < bars.length; i += 1) {
        const gap = bars[i].time - bars[i - 1].time
        // Months differ in length, so a step of m months is 28m–31m days.
        expect(gap).toBeGreaterThanOrEqual(monthCounts[interval] * 28 * DAY)
        expect(gap).toBeLessThanOrEqual(monthCounts[interval] * 31 * DAY)
      }
      // The time of day never changes along a month series.
      for (const bar of bars) {
        expect(new Date(bar.time).getUTCHours()).toBe(20)
      }
    }
  })

  it('keeps OHLC invariants on every bar of every interval', () => {
    for (const interval of INTERVALS) {
      for (const bar of createSyntheticBars(interval)) {
        expect(Number.isFinite(bar.close)).toBe(true)
        expect(bar.low).toBeGreaterThan(0)
        expect(bar.high).toBeGreaterThanOrEqual(Math.max(bar.open, bar.close))
        expect(bar.low).toBeLessThanOrEqual(Math.min(bar.open, bar.close))
        expect(bar.volume).toBeGreaterThan(0)
      }
    }
  })

  it('walks around the base price', () => {
    const closes = createSyntheticBars('1h').map((bar) => bar.close)
    expect(Math.min(...closes)).toBeGreaterThan(200)
    expect(Math.max(...closes)).toBeLessThan(450)
    // Long intervals have more volatility, so they stay in a wider band.
    for (const interval of INTERVALS) {
      const all = createSyntheticBars(interval).map((bar) => bar.close)
      expect(Math.min(...all)).toBeGreaterThan(50)
      expect(Math.max(...all)).toBeLessThan(2000)
    }
  })
})
