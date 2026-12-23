import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import {
  fibonacciWedgeGeometryFor,
  FIBONACCI_WEDGE_RATIOS,
} from './fibonacciWedge.js'
import type { DrawingAnchor } from './types.js'

const bars = Array.from({ length: 5 }, (_, index) => ({
  time: index * 60_000,
  open: 100,
  high: 500,
  low: 10,
  close: 120,
  volume: 1,
}))
const geometry = computeGeometry(800, 600)
const viewport = { barSpacing: 40, rightOffset: 0 }
const scale = createPriceScale(
  { min: 10, max: 500 },
  100,
  geometry.plotHeight,
  DEFAULT_PRICE_SCALE,
)!

describe('Fibonacci Wedge geometry', () => {
  it('projects eleven default arc levels and puts level 1 through the endpoint', () => {
    const anchors: DrawingAnchor[] = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[3]!.time, price: 200 },
    ]
    const result = fibonacciWedgeGeometryFor(
      anchors,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const baseRadius = Math.hypot(
      result.levels[5]!.intersection.x - result.center.x,
      result.levels[5]!.intersection.y - result.center.y,
    )
    const endpoint = result.levels[5]!.intersection

    expect(result.levels.map(({ ratio }) => ratio)).toEqual(
      FIBONACCI_WEDGE_RATIOS,
    )
    expect(result.levels[5]!.price).toBeCloseTo(200)
    expect(result.levels[5]!.radius).toBeCloseTo(baseRadius)
    expect(result.levels[0]!.radius).toBeCloseTo(baseRadius * 0.236)
    expect(result.boundaries).toHaveLength(2)
    expect(result.fill).toHaveLength(26)
    expect(result.boundaries[0][1].x).not.toBeCloseTo(endpoint.x)
  })

  it('uses symmetric 45-degree boundaries around the trend direction', () => {
    const result = fibonacciWedgeGeometryFor(
      [
        { time: bars[1]!.time, price: 100 },
        { time: bars[3]!.time, price: 200 },
      ],
      bars,
      viewport,
      geometry,
      scale,
    )!
    const left = result.boundaries[0][1]
    const right = result.boundaries[1][1]
    const leftAngle = Math.atan2(
      left.y - result.center.y,
      left.x - result.center.x,
    )
    const rightAngle = Math.atan2(
      right.y - result.center.y,
      right.x - result.center.x,
    )
    expect(Math.abs(leftAngle - result.direction)).toBeCloseTo(Math.PI / 4)
    expect(Math.abs(rightAngle - result.direction)).toBeCloseTo(Math.PI / 4)
  })

  it('maps levels through the active log price scale', () => {
    const logScale = createPriceScale(
      { min: 1, max: 1000 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )
    if (!logScale) throw new Error('expected a valid log price scale')
    const result = fibonacciWedgeGeometryFor(
      [
        { time: bars[1]!.time, price: 100 },
        { time: bars[3]!.time, price: 400 },
      ],
      bars,
      viewport,
      geometry,
      logScale,
    )!
    expect(result.levels[5]!.price).toBeCloseTo(400)
    expect(result.levels[5]!.intersection.y).toBeCloseTo(logScale.toY(400))
  })

  it('retains wedge geometry when its origin is offscreen', () => {
    const result = fibonacciWedgeGeometryFor(
      [
        { time: bars[0]!.time, price: 100 },
        { time: 1_500_000, price: 140 },
      ],
      bars,
      { ...viewport, rightOffset: 20 },
      geometry,
      scale,
    )
    expect(result?.center.x).toBeLessThan(geometry.plotX)
    expect(result?.levels).toHaveLength(11)
    expect(result?.fill.some((point) => point.x >= geometry.plotX)).toBe(true)
  })

  it('rejects coincident and invalid log anchors', () => {
    expect(
      fibonacciWedgeGeometryFor(
        [
          { time: bars[1]!.time, price: 100 },
          { time: bars[1]!.time, price: 100 },
        ],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    const logScale = createPriceScale(
      { min: 1, max: 1000 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )
    if (!logScale) throw new Error('expected a valid log price scale')
    expect(
      fibonacciWedgeGeometryFor(
        [
          { time: bars[1]!.time, price: 100 },
          { time: bars[3]!.time, price: -200 },
        ],
        bars,
        viewport,
        geometry,
        logScale,
      ),
    ).toBeNull()
  })
})
