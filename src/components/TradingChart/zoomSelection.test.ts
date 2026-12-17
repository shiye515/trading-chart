import { describe, expect, it } from 'vitest'
import type { Bar } from './model.js'
import { visibleTimeRange } from './model.js'
import { createViewportBounds } from './renderer.js'
import { zoomSelectionResult } from './zoomSelection.js'

const bars: Bar[] = Array.from({ length: 10 }, (_, index) => ({
  time: index * 60_000,
  open: 100 + index,
  high: 102 + index,
  low: 99 + index,
  close: 101 + index,
  volume: 1,
}))
const bounds = createViewportBounds(600, bars.length)

describe('zoomSelectionResult', () => {
  it('fits a valid time and raw-price rectangle', () => {
    const result = zoomSelectionResult(
      bars,
      [
        { time: bars[2]!.time, price: 102 },
        { time: bars[7]!.time, price: 108 },
      ],
      bounds,
    )
    expect(result).not.toBeNull()
    expect(result?.priceRange).toEqual({ min: 102, max: 108 })
    expect(result?.viewport.barSpacing).toBeGreaterThan(bounds.minBarSpacing)
    const visible = visibleTimeRange(bars, result!.viewport, bounds.plotWidth)
    expect(visible).not.toBeNull()
    expect(Math.abs(visible!.from - bars[2]!.time)).toBeLessThanOrEqual(60_000)
    expect(Math.abs(visible!.to - bars[7]!.time)).toBeLessThanOrEqual(60_000)
  })

  it('normalizes reversed endpoints', () => {
    const forward = zoomSelectionResult(
      bars,
      [
        { time: bars[2]!.time, price: 102 },
        { time: bars[7]!.time, price: 108 },
      ],
      bounds,
    )
    const reverse = zoomSelectionResult(
      bars,
      [
        { time: bars[7]!.time, price: 108 },
        { time: bars[2]!.time, price: 102 },
      ],
      bounds,
    )
    expect(reverse).toEqual(forward)
  })

  it('rejects missing bars, collapsed time/price ranges and non-finite anchors', () => {
    expect(zoomSelectionResult([], [], bounds)).toBeNull()
    expect(zoomSelectionResult([bars[0]!], [], bounds)).toBeNull()
    expect(
      zoomSelectionResult(
        bars,
        [
          { time: bars[3]!.time, price: 102 },
          { time: bars[3]!.time, price: 108 },
        ],
        bounds,
      ),
    ).toBeNull()
    expect(
      zoomSelectionResult(
        bars,
        [
          { time: bars[2]!.time, price: 102 },
          { time: bars[7]!.time, price: 102 },
        ],
        bounds,
      ),
    ).toBeNull()
    expect(
      zoomSelectionResult(
        bars,
        [
          { time: Number.NaN, price: 102 },
          { time: bars[7]!.time, price: 108 },
        ],
        bounds,
      ),
    ).toBeNull()
  })

  it('rejects ranges outside the loaded history', () => {
    expect(
      zoomSelectionResult(
        bars,
        [
          { time: -1_000_000, price: 102 },
          { time: -500_000, price: 108 },
        ],
        bounds,
      ),
    ).toBeNull()
  })
})
