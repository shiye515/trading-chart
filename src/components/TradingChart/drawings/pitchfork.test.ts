import { describe, expect, it } from 'vitest'
import { pitchforkGeometry } from './pitchfork.js'

describe('pitchforkGeometry', () => {
  const bounds = { plotX: 10, plotWidth: 90, plotHeight: 100 }

  it('draws the median through the pivots midpoint and parallel boundaries', () => {
    const geometry = pitchforkGeometry(
      [
        { x: 20, y: 50 },
        { x: 30, y: 30 },
        { x: 30, y: 70 },
      ],
      bounds,
    )!
    expect(geometry.median).toEqual([
      { x: 20, y: 50 },
      { x: 100, y: 50 },
    ])
    expect(geometry.upper).toEqual([
      { x: 30, y: 30 },
      { x: 100, y: 30 },
    ])
    expect(geometry.lower).toEqual([
      { x: 30, y: 70 },
      { x: 100, y: 70 },
    ])
  })

  it('clips sloped and vertical rays to the plot rectangle', () => {
    const diagonal = pitchforkGeometry(
      [
        { x: 10, y: 20 },
        { x: 20, y: 40 },
        { x: 20, y: 60 },
      ],
      { plotX: 0, plotWidth: 100, plotHeight: 100 },
    )!
    expect(diagonal.median?.[0]).toEqual({ x: 10, y: 20 })
    expect(diagonal.median?.[1].x).toBeCloseTo(10 + (80 * 10) / 30)
    expect(diagonal.median?.[1].y).toBe(100)
    expect(diagonal.upper?.[1]).toEqual({ x: 40, y: 100 })
    expect(diagonal.lower?.[1].x).toBeCloseTo(20 + (40 * 10) / 30)
    expect(diagonal.lower?.[1].y).toBe(100)

    const vertical = pitchforkGeometry(
      [
        { x: 20, y: 10 },
        { x: 30, y: 40 },
        { x: 10, y: 40 },
      ],
      bounds,
    )!
    expect(vertical.median).toEqual([
      { x: 20, y: 10 },
      { x: 20, y: 100 },
    ])
    expect(vertical.upper).toEqual([
      { x: 30, y: 40 },
      { x: 30, y: 100 },
    ])
    expect(vertical.lower).toEqual([
      { x: 10, y: 40 },
      { x: 10, y: 100 },
    ])
  })

  it('clips a ray whose anchor begins outside and rejects zero direction', () => {
    const clipped = pitchforkGeometry(
      [
        { x: -10, y: 50 },
        { x: 0, y: 40 },
        { x: 0, y: 60 },
      ],
      { plotX: 0, plotWidth: 100, plotHeight: 100 },
    )!
    expect(clipped.median).toEqual([
      { x: 0, y: 50 },
      { x: 100, y: 50 },
    ])
    const degenerate = pitchforkGeometry(
      [
        { x: 20, y: 50 },
        { x: 30, y: 30 },
        { x: 10, y: 70 },
      ],
      bounds,
    )!
    expect(degenerate).toEqual({ median: null, upper: null, lower: null })
    expect(pitchforkGeometry([], bounds)).toBeNull()
  })
})
