import { describe, expect, it } from 'vitest'
import {
  nearestBarIndexAtTime,
  syncedCrosshairXAtTime,
} from './gridCrosshairSync.js'

describe('grid crosshair time mapping', () => {
  const bars = [100, 200, 300].map((time) => ({ time }))

  it('chooses an exact or nearest bar and resolves midpoint ties earlier', () => {
    expect(nearestBarIndexAtTime(bars, 200)).toBe(1)
    expect(nearestBarIndexAtTime(bars, 240)).toBe(1)
    expect(nearestBarIndexAtTime(bars, 250)).toBe(1)
    expect(nearestBarIndexAtTime(bars, 260)).toBe(2)
    expect(nearestBarIndexAtTime(bars, 50)).toBe(0)
    expect(nearestBarIndexAtTime(bars, 350)).toBe(2)
  })

  it('maps local bar centers through the viewport and hides off-view times', () => {
    const viewport = { barSpacing: 10, rightOffset: 1 }
    expect(syncedCrosshairXAtTime(bars, viewport, 100, 300)).toBe(90)
    expect(syncedCrosshairXAtTime(bars, viewport, 100, 200)).toBe(80)
    expect(
      syncedCrosshairXAtTime(
        bars,
        { barSpacing: 10, rightOffset: 30 },
        100,
        300,
      ),
    ).toBeNull()
    expect(syncedCrosshairXAtTime([], viewport, 100, 200)).toBeNull()
    expect(syncedCrosshairXAtTime(bars, viewport, 0, 200)).toBeNull()
  })
})
