import { describe, expect, it } from 'vitest'
import {
  DEFAULT_INTERVAL,
  INTERVALS,
  INTERVAL_GROUPS,
  RANGE_TABS,
  addIntervals,
  intervalDurationMs,
  intervalLabel,
  isInterval,
  isMonthInterval,
} from './intervals.js'

const HOUR = 3_600_000
const DAY = 24 * HOUR
const at = (year: number, month: number, day: number, hours = 0): number =>
  Date.UTC(year, month - 1, day, hours)

describe('intervals', () => {
  it('lists the 16 intervals in three groups', () => {
    expect(
      INTERVAL_GROUPS.map((group) => [group.heading, group.items.length]),
    ).toEqual([
      ['Minutes', 6],
      ['Hours', 4],
      ['Days', 6],
    ])
    expect(INTERVALS).toEqual([
      '1m',
      '3m',
      '5m',
      '15m',
      '30m',
      '45m',
      '1h',
      '2h',
      '3h',
      '4h',
      '1D',
      '1W',
      '1M',
      '3M',
      '6M',
      '12M',
    ])
    expect(DEFAULT_INTERVAL).toBe('1h')
  })

  it('has a full label for every interval', () => {
    expect(INTERVALS.map(intervalLabel)).toEqual([
      '1 minute',
      '3 minutes',
      '5 minutes',
      '15 minutes',
      '30 minutes',
      '45 minutes',
      '1 hour',
      '2 hours',
      '3 hours',
      '4 hours',
      '1 day',
      '1 week',
      '1 month',
      '3 months',
      '6 months',
      '12 months',
    ])
  })

  it('recognises interval ids', () => {
    expect(isInterval('1h')).toBe(true)
    expect(isInterval('2d')).toBe(false)
    expect(isInterval(undefined)).toBe(false)
  })

  it('tells month-based intervals apart', () => {
    expect(isMonthInterval('1M')).toBe(true)
    expect(isMonthInterval('12M')).toBe(true)
    expect(isMonthInterval('1W')).toBe(false)
    expect(isMonthInterval('1h')).toBe(false)
  })

  it('measures every interval', () => {
    expect(intervalDurationMs('5m')).toBe(5 * 60_000)
    expect(intervalDurationMs('1W')).toBe(7 * DAY)
    expect(intervalDurationMs('12M')).toBe(365.25 * DAY)
  })
})

describe('addIntervals', () => {
  it('steps fixed intervals by their length', () => {
    const start = at(2026, 12, 11, 20)
    expect(addIntervals(start, '1h', 3)).toBe(at(2026, 12, 11, 23))
    expect(addIntervals(start, '1h', -2)).toBe(at(2026, 12, 11, 18))
    expect(addIntervals(start, '1D', -1)).toBe(start - DAY)
    expect(addIntervals(start, '1W', 2)).toBe(at(2026, 12, 25, 20))
  })

  it('steps by calendar months and keeps the time of day', () => {
    expect(addIntervals(at(2026, 1, 31, 9), '1M', 1)).toBe(at(2026, 2, 28, 9))
    expect(addIntervals(at(2026, 2, 28, 9), '1M', 1)).toBe(at(2026, 3, 28, 9))
    expect(addIntervals(at(2024, 1, 31), '1M', 1)).toBe(at(2024, 2, 29))
    expect(addIntervals(at(2026, 12, 15), '3M', -1)).toBe(at(2026, 9, 15))
    expect(addIntervals(at(2026, 12, 11, 20), '12M', -5)).toBe(
      at(2021, 12, 11, 20),
    )
    expect(addIntervals(at(2026, 11, 11, 20), '1M', -1)).toBe(
      at(2026, 10, 11, 20),
    )
  })
})

describe('RANGE_TABS', () => {
  const end = at(2026, 12, 11, 20)

  it('maps the seven tabs to their intervals', () => {
    expect(RANGE_TABS.map((tab) => [tab.id, tab.interval])).toEqual([
      ['5y', '1W'],
      ['1y', '1W'],
      ['6m', '2h'],
      ['3m', '1h'],
      ['1m', '30m'],
      ['5d', '5m'],
      ['1d', '1m'],
    ])
  })

  it('starts each range the right distance before the end', () => {
    expect(RANGE_TABS.map((tab) => tab.start(end))).toEqual([
      at(2021, 12, 11, 20),
      at(2025, 12, 11, 20),
      at(2026, 6, 11, 20),
      at(2026, 9, 11, 20),
      at(2026, 11, 11, 20),
      end - 5 * DAY,
      end - DAY,
    ])
  })

  it('names the range in the tooltip', () => {
    expect(RANGE_TABS.map((tab) => tab.tooltip)).toEqual([
      '5 years in 1 week intervals',
      '1 year in 1 week intervals',
      '6 months in 2 hours intervals',
      '3 months in 1 hour intervals',
      '1 month in 30 minutes intervals',
      '5 days in 5 minutes intervals',
      '1 day in 1 minute intervals',
    ])
  })
})
