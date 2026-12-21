import { describe, expect, it } from 'vitest'
import type { Bar } from '../model.js'
import {
  calculateAnchoredVwap,
  snapAnchoredVwapAnchor,
} from './anchoredVwap.js'

const bar = (
  time: number,
  high: number,
  low: number,
  close: number,
  volume: number,
): Bar => ({ time, open: close, high, low, close, volume })

describe('Anchored VWAP calculation', () => {
  it('snaps anchor time to the nearest bar and uses its close for the handle', () => {
    const bars = [bar(0, 12, 8, 10, 1), bar(60_000, 15, 9, 12, 1)]
    expect(snapAnchoredVwapAnchor(bars, 40_000)).toEqual({
      index: 1,
      anchor: { time: 60_000, price: 12 },
    })
    expect(snapAnchoredVwapAnchor(bars, 30_000)?.index).toBe(0)
    expect(snapAnchoredVwapAnchor([], 30_000)).toBeNull()
  })

  it('weights typical prices cumulatively from the snapped anchor bar', () => {
    const bars = [
      bar(0, 30, 10, 20, 100),
      bar(60_000, 14, 10, 12, 2),
      bar(120_000, 21, 15, 18, 1),
    ]
    expect(calculateAnchoredVwap(bars, 60_000)).toEqual([
      { time: 60_000, value: 12 },
      { time: 120_000, value: 14 },
    ])
  })

  it('skips invalid OHLC and non-positive or non-finite volume while carrying the last value', () => {
    const bars = [
      bar(0, 20, 10, 15, 0),
      bar(60_000, 21, 11, 16, 2),
      bar(120_000, 30, 20, 25, Number.NaN),
      bar(180_000, Number.NaN, 8, 10, 100),
      bar(240_000, 30, 20, 25, -1),
      { ...bar(270_000, 24, 12, 18, 5), open: Number.NaN },
      bar(300_000, 24, 12, 18, 1),
    ]
    expect(calculateAnchoredVwap(bars, 0)).toEqual([
      { time: 60_000, value: 16 },
      { time: 120_000, value: 16 },
      { time: 180_000, value: 16 },
      { time: 240_000, value: 16 },
      { time: 270_000, value: 16 },
      { time: 300_000, value: 50 / 3 },
    ])
  })

  it('returns no values until a positive finite volume contributes', () => {
    const bars = [
      bar(0, 15, 10, 12, 0),
      bar(60_000, Number.POSITIVE_INFINITY, 10, 12, 1),
      bar(120_000, 18, 10, 12, 3),
    ]
    expect(calculateAnchoredVwap(bars, 0)).toEqual([
      { time: 120_000, value: 13.333333333333334 },
    ])
  })

  it('skips contributions that overflow typical-price or cumulative totals', () => {
    const bars = [
      bar(0, 1e308, 1e308, 1e308, 1),
      bar(60_000, 20, 10, 15, 1e308),
      bar(120_000, 18, 12, 15, 1),
    ]
    expect(calculateAnchoredVwap(bars, 0)).toEqual([
      { time: 120_000, value: 15 },
    ])
  })

  it('recalculates the latest cumulative value when new bars arrive', () => {
    const initial = [bar(0, 12, 8, 10, 2), bar(60_000, 15, 9, 12, 2)]
    const updated = [...initial, bar(120_000, 20, 10, 15, 4)]
    expect(calculateAnchoredVwap(updated, 0).at(-1)?.value).not.toBe(
      calculateAnchoredVwap(initial, 0).at(-1)?.value,
    )
  })
})
