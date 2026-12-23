import { describe, expect, it } from 'vitest'
import { polylineSegmentsFor } from './polyline.js'

describe('Polyline segment geometry', () => {
  it('preserves the order of every adjacent segment', () => {
    const points = [
      { x: 2, y: 3 },
      { x: 12, y: 8 },
      { x: 20, y: 18 },
      { x: 35, y: 10 },
    ]
    expect(polylineSegmentsFor(points)).toEqual([
      [points[0], points[1]],
      [points[1], points[2]],
      [points[2], points[3]],
    ])
  })

  it('keeps an open path without a closing edge', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ]
    const segments = polylineSegmentsFor(points)
    expect(segments).toHaveLength(2)
    expect(segments.at(-1)).toEqual([points[1], points[2]])
    expect(segments).not.toContainEqual([points[2], points[0]])
  })

  it('skips repeated points and segments touching invalid points', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 0 },
      { x: Number.NaN, y: 4 },
      { x: 10, y: 10 },
      { x: 20, y: 10 },
    ]
    expect(polylineSegmentsFor(points)).toEqual([
      [points[0], points[1]],
      [points[4], points[5]],
    ])
  })

  it('returns no segments for empty or single-point paths', () => {
    expect(polylineSegmentsFor([])).toEqual([])
    expect(polylineSegmentsFor([{ x: 1, y: 2 }])).toEqual([])
  })
})
