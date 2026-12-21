import { describe, expect, it } from 'vitest'
import {
  parallelChannelContains,
  parallelChannelGeometry,
} from './parallelChannel.js'

const closePoint = (
  actual: { x: number; y: number },
  expected: { x: number; y: number },
) => {
  expect(actual.x).toBeCloseTo(expected.x, 6)
  expect(actual.y).toBeCloseTo(expected.y, 6)
}

describe('parallel channel geometry', () => {
  it('derives the perpendicular offset, parallel boundary and center line', () => {
    const geometry = parallelChannelGeometry([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 4, y: 3 },
    ])!
    closePoint(geometry.outer[0], { x: 0, y: 3 })
    closePoint(geometry.outer[1], { x: 10, y: 3 })
    closePoint(geometry.center[0], { x: 0, y: 1.5 })
    closePoint(geometry.center[1], { x: 10, y: 1.5 })
    expect(parallelChannelContains(4, 1, geometry.band)).toBe(true)
    expect(parallelChannelContains(4, 4, geometry.band)).toBe(false)
  })

  it('supports negative perpendicular offsets and sloped baselines', () => {
    const geometry = parallelChannelGeometry([
      { x: 0, y: 0 },
      { x: 8, y: 6 },
      { x: 1, y: -2 },
    ])!
    const baseDirection = {
      x: geometry.baseline[1].x - geometry.baseline[0].x,
      y: geometry.baseline[1].y - geometry.baseline[0].y,
    }
    const outerDirection = {
      x: geometry.outer[1].x - geometry.outer[0].x,
      y: geometry.outer[1].y - geometry.outer[0].y,
    }
    expect(baseDirection.x * outerDirection.y).toBeCloseTo(
      baseDirection.y * outerDirection.x,
    )
    expect(geometry.outer[0].y).toBeLessThan(geometry.baseline[0].y)
  })

  it('handles horizontal and vertical baselines and rejects a degenerate baseline', () => {
    const horizontal = parallelChannelGeometry([
      { x: 1, y: 4 },
      { x: 9, y: 4 },
      { x: 5, y: 8 },
    ])!
    closePoint(horizontal.outer[0], { x: 1, y: 8 })
    const vertical = parallelChannelGeometry([
      { x: 3, y: 1 },
      { x: 3, y: 9 },
      { x: 6, y: 5 },
    ])!
    closePoint(vertical.outer[0], { x: 6, y: 1 })
    expect(
      parallelChannelGeometry([
        { x: 1, y: 1 },
        { x: 1, y: 1 },
        { x: 2, y: 3 },
      ]),
    ).toBeNull()
  })
})
