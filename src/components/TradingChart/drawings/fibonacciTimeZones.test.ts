import { describe, expect, it } from 'vitest'
import type { Bar } from '../model.js'
import {
  FIBONACCI_TIME_ZONE_RATIOS,
  fibonacciTimeZoneIndices,
} from './fibonacciTimeZones.js'

const bars: Bar[] = [
  { time: 0, open: 1, high: 2, low: 0, close: 1, volume: 1 },
  { time: 60_000, open: 2, high: 3, low: 1, close: 2, volume: 1 },
  { time: 3_600_000, open: 3, high: 4, low: 2, close: 3, volume: 1 },
  { time: 30_000_000, open: 4, high: 5, low: 3, close: 4, volume: 1 },
  { time: 30_060_000, open: 5, high: 6, low: 4, close: 5, volume: 1 },
]

describe('Fibonacci Time Zones', () => {
  it('uses bar-index distance instead of elapsed clock time', () => {
    const zones = fibonacciTimeZoneIndices(
      [
        { time: bars[1]!.time, price: 20 },
        { time: bars[3]!.time, price: 200 },
      ],
      bars,
    )
    expect(zones.map(({ ratio }) => ratio)).toEqual(FIBONACCI_TIME_ZONE_RATIOS)
    expect(zones.map(({ index }) => index)).toEqual(
      FIBONACCI_TIME_ZONE_RATIOS.map((ratio) => 1 + 2 * ratio),
    )
  })

  it('projects backwards when the second anchor is earlier', () => {
    const zones = fibonacciTimeZoneIndices(
      [
        { time: bars[3]!.time, price: 200 },
        { time: bars[1]!.time, price: 20 },
      ],
      bars,
    )
    expect(zones.map(({ index }) => index)).toEqual(
      FIBONACCI_TIME_ZONE_RATIOS.map((ratio) => 3 - 2 * ratio),
    )
  })

  it('includes future indices and deduplicates a zero-width interval', () => {
    const anchors = [
      { time: bars[3]!.time, price: 100 },
      { time: bars[4]!.time, price: 110 },
    ]
    const zones = fibonacciTimeZoneIndices(anchors, bars)
    expect(zones.at(-1)!.index).toBeGreaterThan(bars.length - 1)
    expect(
      fibonacciTimeZoneIndices(
        [anchors[0]!, { time: anchors[0]!.time, price: 500 }],
        bars,
      ),
    ).toEqual([{ ratio: 0, index: 3 }])
    expect(fibonacciTimeZoneIndices([anchors[0]!], bars)).toEqual([
      { ratio: 0, index: 3 },
    ])
    expect(fibonacciTimeZoneIndices(anchors, [])).toEqual([])
  })
})
