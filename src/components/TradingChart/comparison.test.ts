import { describe, expect, it } from 'vitest'
import type { Bar } from './model.js'
import {
  comparisonSeriesThroughTime,
  normalizeComparisonSeries,
} from './comparison.js'

const bar = (time: number, close: number): Bar => ({
  time,
  open: close,
  high: close,
  low: close,
  close,
  volume: 1,
})

const comparison = (bars: readonly Bar[]) => ({
  symbol: 'COMP',
  title: 'Comparison',
  color: '#123456',
  bars,
})

describe('normalizeComparisonSeries', () => {
  it('limits comparison bars to the replay cursor without mutating the source', () => {
    const source = comparison([bar(10, 50), bar(20, 55), bar(30, 60)])
    const result = comparisonSeriesThroughTime([source], 20)
    expect(result[0]!.bars.map((item) => item.time)).toEqual([10, 20])
    expect(source.bars).toHaveLength(3)
  })

  it('rebases comparison closes into primary price units and percent changes', () => {
    const primary = [bar(10, 100), bar(20, 110), bar(30, 120)]
    const result = normalizeComparisonSeries(
      primary,
      comparison([bar(10, 50), bar(20, 55), bar(30, 40)]),
      0,
      2,
    )

    expect(result).toMatchObject({
      symbol: 'COMP',
      title: 'Comparison',
      color: '#123456',
    })
    expect(result.points.map(({ index, time }) => ({ index, time }))).toEqual([
      { index: 0, time: 10 },
      { index: 1, time: 20 },
      { index: 2, time: 30 },
    ])
    expect(result.points[0]?.normalizedPrice).toBeCloseTo(100, 8)
    expect(result.points[1]?.normalizedPrice).toBeCloseTo(110, 8)
    expect(result.points[2]?.normalizedPrice).toBeCloseTo(80, 8)
    expect(result.points[0]?.changePercent).toBeCloseTo(0, 8)
    expect(result.points[1]?.changePercent).toBeCloseTo(10, 8)
    expect(result.points[2]?.changePercent).toBeCloseTo(-20, 8)
  })

  it('aligns only exact UTC buckets and preserves gaps', () => {
    const result = normalizeComparisonSeries(
      [bar(10, 100), bar(20, 100), bar(30, 100), bar(40, 100)],
      comparison([bar(10, 20), bar(30, 22), bar(40, 18)]),
      0,
      3,
    )

    expect(result.points.map(({ index }) => index)).toEqual([0, 2, 3])
    expect(result.points.map(({ changePercent }) => changePercent)).toEqual([
      expect.closeTo(0, 8),
      expect.closeTo(10, 8),
      expect.closeTo(-10, 8),
    ])
  })

  it('uses the first aligned comparison bar inside the visible range', () => {
    const result = normalizeComparisonSeries(
      [bar(10, 100), bar(20, 110), bar(30, 120), bar(40, 130)],
      comparison([bar(10, 20), bar(30, 25), bar(40, 30)]),
      1,
      3,
    )

    expect(result.points.map(({ index, time }) => ({ index, time }))).toEqual([
      { index: 2, time: 30 },
      { index: 3, time: 40 },
    ])
    expect(result.points[0]?.normalizedPrice).toBeCloseTo(110, 8)
    expect(result.points[0]?.changePercent).toBeCloseTo(0, 8)
    expect(result.points[1]?.normalizedPrice).toBeCloseTo(132, 8)
    expect(result.points[1]?.changePercent).toBeCloseTo(20, 8)
  })

  it('returns no line for empty, unmatched, or non-positive bases', () => {
    const primary = [bar(10, 100), bar(20, 110)]
    expect(
      normalizeComparisonSeries(primary, comparison([]), 0, 1).points,
    ).toEqual([])
    expect(
      normalizeComparisonSeries(primary, comparison([bar(15, 50)]), 0, 1)
        .points,
    ).toEqual([])
    expect(
      normalizeComparisonSeries(
        [bar(10, 0), bar(20, 1)],
        comparison([bar(10, 50), bar(20, 55)]),
        0,
        1,
      ).points,
    ).toEqual([])
  })
})
