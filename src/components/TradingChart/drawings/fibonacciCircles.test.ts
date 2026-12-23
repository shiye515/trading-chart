import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import {
  fibonacciCirclesGeometryFor,
  FIBONACCI_CIRCLES_RATIOS,
} from './fibonacciCircles.js'
import type { DrawingAnchor } from './types.js'

const bars = Array.from({ length: 5 }, (_, index) => ({
  time: index * 60_000,
  open: 100,
  high: 220,
  low: 80,
  close: 120,
  volume: 1,
}))
const geometry = computeGeometry(800, 600)
const viewport = { barSpacing: 40, rightOffset: 0 }
const scale = createPriceScale(
  { min: 50, max: 500 },
  100,
  geometry.plotHeight,
  DEFAULT_PRICE_SCALE,
)!

describe('Fibonacci Circles geometry', () => {
  it('uses eleven default coefficients and the 1.0 circle passes through the second anchor', () => {
    const anchors: DrawingAnchor[] = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[3]!.time, price: 200 },
    ]
    const result = fibonacciCirclesGeometryFor(
      anchors,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const baseRadius = Math.hypot(
      result.baseline[1].x - result.baseline[0].x,
      result.baseline[1].y - result.baseline[0].y,
    )

    expect(FIBONACCI_CIRCLES_RATIOS).toEqual([
      0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236, 4.618,
    ])
    expect(result.circles).toHaveLength(11)
    expect(result.circles[5]!.price).toBeCloseTo(200)
    expect(result.circles[5]!.radius).toBeCloseTo(baseRadius)
    expect(result.circles[0]!.radius).toBeCloseTo(baseRadius * 0.236)
  })

  it('interpolates circle intersections in log-price space', () => {
    const logScale = createPriceScale(
      { min: 10, max: 1000 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )
    if (!logScale) throw new Error('expected a valid log price scale')
    const result = fibonacciCirclesGeometryFor(
      [
        { time: bars[1]!.time, price: 100 },
        { time: bars[3]!.time, price: 400 },
      ],
      bars,
      viewport,
      geometry,
      logScale,
    )!
    expect(result.circles[2]!.price).toBeCloseTo(200)
    expect(result.circles[5]!.price).toBeCloseTo(400)
  })

  it('retains circle paths when the center is panned offscreen', () => {
    const result = fibonacciCirclesGeometryFor(
      [
        { time: bars[0]!.time, price: 100 },
        { time: 1_500_000, price: 120 },
      ],
      bars,
      { ...viewport, rightOffset: 20 },
      geometry,
      scale,
    )
    expect(result?.baseline[0].x).toBeLessThan(geometry.plotX)
    expect(result?.circles).toHaveLength(11)
    expect(
      result?.circles.at(-1)?.points.some((point) => point.x >= geometry.plotX),
    ).toBe(true)
  })

  it('rejects coincident anchors and non-positive log anchors', () => {
    expect(
      fibonacciCirclesGeometryFor(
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
      { min: 10, max: 1000 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )
    if (!logScale) throw new Error('expected a valid log price scale')
    expect(
      fibonacciCirclesGeometryFor(
        [
          { time: bars[1]!.time, price: -100 },
          { time: bars[3]!.time, price: 200 },
        ],
        bars,
        viewport,
        geometry,
        logScale,
      ),
    ).toBeNull()
  })
})
