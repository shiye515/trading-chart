import { it, expect } from 'vitest'
import { aggregateMinutes, bucketStart, isValidMinute } from './aggregation.js'
import { INTERVALS } from './intervals.js'

const start = Date.UTC(2024, 0, 1)
const minute = {
  time: start + 60000,
  open: 10,
  high: 13,
  low: 9,
  close: 12,
  volume: 4,
}

it.each(INTERVALS)('starts %s at the Monday New Year boundary', (interval) => {
  expect(bucketStart(start, interval)).toBe(start)
  expect(bucketStart(start - 60000, interval)).toBeLessThan(start)
  expect(bucketStart(start + 59999, interval)).toBe(start)
})

it('aligns weeks, quarters, half years and leap months in UTC', () => {
  expect(bucketStart(start - 60000, '1W')).toBe(Date.UTC(2023, 11, 25))
  expect(bucketStart(start - 60000, '3M')).toBe(Date.UTC(2023, 9, 1))
  expect(bucketStart(start - 60000, '6M')).toBe(Date.UTC(2023, 6, 1))
  expect(bucketStart(Date.UTC(2024, 1, 29, 23, 59), '1M')).toBe(
    Date.UTC(2024, 1, 1),
  )
  expect(bucketStart(Date.UTC(2024, 1, 29, 23, 59), '45m')).toBe(
    Date.UTC(2024, 1, 29, 23, 15),
  )
})

it('merges sparse minutes without filling missing buckets or mutating inputs', () => {
  const last = { ...minute, time: start + 600000 }
  const rows = aggregateMinutes(
    [
      Object.freeze(minute),
      {
        time: start + 240000,
        open: 12,
        high: 15,
        low: 11,
        close: 14,
        volume: 6,
      },
      last,
    ],
    '5m',
  )
  expect(rows).toEqual([
    { time: start, open: 10, high: 15, low: 9, close: 14, volume: 10 },
    last,
  ])
})

it('rejects invalid minute snapshots', () => {
  expect(isValidMinute(minute)).toBe(true)
  for (const patch of [
    { time: 1 },
    { time: Infinity },
    { open: NaN },
    { high: 11 },
    { low: 11 },
    { volume: -1 },
  ])
    expect(isValidMinute({ ...minute, ...patch })).toBe(false)
})
