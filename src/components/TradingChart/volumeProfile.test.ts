import { describe, expect, it } from 'vitest'
import {
  barsInFixedVolumeProfileRange,
  calculateVisibleVolumeProfile,
} from './volumeProfile.js'
import type { Bar } from './model.js'

const bar = (
  time: number,
  open: number,
  high: number,
  low: number,
  close: number,
  volume: number,
): Bar => ({ time, open, high, low, close, volume })

describe('calculateVisibleVolumeProfile', () => {
  it('selects inclusive fixed range bars regardless of anchor order', () => {
    const values = [
      bar(1, 1, 2, 0, 1, 1),
      bar(2, 1, 2, 0, 1, 2),
      bar(3, 1, 2, 0, 1, 3),
    ]
    expect(barsInFixedVolumeProfileRange(values, 3, 1)).toEqual(values)
    expect(barsInFixedVolumeProfileRange(values, 1.5, 2.5)).toEqual([values[1]])
    expect(barsInFixedVolumeProfileRange(values, 4, 5)).toEqual([])
  })

  it('shares volume uniformly over every intersected row and splits by direction', () => {
    const profile = calculateVisibleVolumeProfile(
      [bar(1, 10, 14, 8, 12, 8), bar(2, 12, 16, 10, 11, 4)],
      4,
      70,
    )!
    expect(profile.rows.map((row) => row.totalVolume)).toEqual([
      2,
      expect.closeTo(10 / 3),
      expect.closeTo(10 / 3),
      expect.closeTo(10 / 3),
    ])
    expect(profile.rows.map((row) => row.upVolume)).toEqual([2, 2, 2, 2])
    expect(profile.rows.map((row) => row.downVolume)).toEqual([
      0,
      expect.closeTo(4 / 3),
      expect.closeTo(4 / 3),
      expect.closeTo(4 / 3),
    ])
    expect(profile.totalVolume).toBeCloseTo(12)
  })

  it('selects the lower-priced POC on ties and expands value area by adjacent volume', () => {
    const profile = calculateVisibleVolumeProfile(
      [bar(1, 9, 10, 8, 9, 2), bar(2, 13, 14, 12, 13, 2)],
      4,
      70,
    )!
    expect(profile.rows.map((row) => row.totalVolume)).toEqual([1, 1, 1, 1])
    expect(profile.pocIndex).toBe(0)
    expect(profile.valueAreaLowIndex).toBe(0)
    expect(profile.valueAreaHighIndex).toBe(2)
    expect(profile.valueAreaVolume).toBe(3)
  })

  it('puts flat bars into one row and skips invalid or zero-volume bars', () => {
    const flat = calculateVisibleVolumeProfile(
      [bar(1, 100, 100, 100, 100, 3)],
      4,
      70,
    )!
    expect(flat.rows.filter((row) => row.totalVolume > 0)).toHaveLength(1)
    expect(flat.totalVolume).toBe(3)
    const mixed = calculateVisibleVolumeProfile(
      [
        bar(1, 10, 12, 8, 11, 6),
        bar(2, 10, 8, 12, 9, 50),
        bar(3, 10, 12, 8, 11, 0),
      ],
      4,
      70,
    )!
    expect(mixed.totalVolume).toBe(6)
    expect(
      calculateVisibleVolumeProfile([bar(1, 10, 12, 8, 11, 0)], 4, 70),
    ).toBeNull()
  })

  it('rejects invalid profile input settings', () => {
    const bars = [bar(1, 10, 12, 8, 11, 4)]
    expect(calculateVisibleVolumeProfile(bars, 0, 70)).toBeNull()
    expect(calculateVisibleVolumeProfile(bars, 4.5, 70)).toBeNull()
    expect(calculateVisibleVolumeProfile(bars, 4, 0)).toBeNull()
    expect(calculateVisibleVolumeProfile(bars, 4, 101)).toBeNull()
  })
})
