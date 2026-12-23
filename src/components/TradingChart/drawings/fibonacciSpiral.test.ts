import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import {
  fibonacciSpiralGeometryFor,
  FIBONACCI_SPIRAL_GOLDEN_RATIO,
  FIBONACCI_SPIRAL_SAMPLES_PER_TURN,
} from './fibonacciSpiral.js'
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

const anchors: DrawingAnchor[] = [
  { time: bars[1]!.time, price: 100 },
  { time: bars[2]!.time, price: 140 },
]

describe('Fibonacci Spiral geometry', () => {
  it('starts at the radius-reference anchor and grows by phi per quarter turn', () => {
    const result = fibonacciSpiralGeometryFor(
      anchors,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const radiusAt = (index: number) =>
      Math.hypot(
        result.points[index]!.x - result.center.x,
        result.points[index]!.y - result.center.y,
      )
    const quarterTurn = FIBONACCI_SPIRAL_SAMPLES_PER_TURN / 4

    expect(result.points).toHaveLength(
      4 * FIBONACCI_SPIRAL_SAMPLES_PER_TURN + 1,
    )
    expect(result.points[0]!.x).toBeCloseTo(result.initialPoint.x)
    expect(result.points[0]!.y).toBeCloseTo(result.initialPoint.y)
    expect(radiusAt(quarterTurn) / radiusAt(0)).toBeCloseTo(
      FIBONACCI_SPIRAL_GOLDEN_RATIO,
    )
    expect(radiusAt(2 * quarterTurn) / radiusAt(quarterTurn)).toBeCloseTo(
      FIBONACCI_SPIRAL_GOLDEN_RATIO,
    )
  })

  it('turns clockwise in screen coordinates', () => {
    const result = fibonacciSpiralGeometryFor(
      anchors,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const startAngle = Math.atan2(
      result.points[0]!.y - result.center.y,
      result.points[0]!.x - result.center.x,
    )
    const nextAngle = Math.atan2(
      result.points[1]!.y - result.center.y,
      result.points[1]!.x - result.center.x,
    )
    expect(nextAngle).toBeGreaterThan(startAngle)
  })

  it('recalculates from raw anchors in logarithmic mode', () => {
    const logScale = createPriceScale(
      { min: 1, max: 1000 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )
    if (!logScale) throw new Error('expected a valid log price scale')
    const result = fibonacciSpiralGeometryFor(
      [
        { time: bars[1]!.time, price: 100 },
        { time: bars[2]!.time, price: 400 },
      ],
      bars,
      viewport,
      geometry,
      logScale,
    )!
    expect(result.initialPoint.y).toBeCloseTo(logScale.toY(400))
    expect(result.points.at(-1)!.x).not.toBeCloseTo(result.initialPoint.x)
  })

  it('keeps a spiral with its center panned offscreen', () => {
    const result = fibonacciSpiralGeometryFor(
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
    expect(result?.points.some((point) => point.x >= geometry.plotX)).toBe(true)
  })

  it('rejects coincident anchors and invalid log prices', () => {
    expect(
      fibonacciSpiralGeometryFor(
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
      fibonacciSpiralGeometryFor(
        [
          { time: bars[1]!.time, price: 100 },
          { time: bars[2]!.time, price: 0 },
        ],
        bars,
        viewport,
        geometry,
        logScale,
      ),
    ).toBeNull()
  })
})
