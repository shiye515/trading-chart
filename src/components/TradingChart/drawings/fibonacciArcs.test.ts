import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import { fibonacciArcsGeometryFor } from './fibonacciArcs.js'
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
  { min: 50, max: 250 },
  100,
  geometry.plotHeight,
  DEFAULT_PRICE_SCALE,
)!

describe('Fibonacci Arcs geometry', () => {
  it('draws the three default forward arcs at their baseline ratios', () => {
    const anchors: DrawingAnchor[] = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[3]!.time, price: 200 },
    ]
    const result = fibonacciArcsGeometryFor(
      anchors,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const distance = Math.hypot(
      result.baseline[1].x - result.baseline[0].x,
      result.baseline[1].y - result.baseline[0].y,
    )

    expect(result.arcs.map(({ ratio }) => ratio)).toEqual([0.382, 0.5, 0.618])
    for (const arc of result.arcs) {
      expect(arc.radius).toBeCloseTo(distance * arc.ratio)
      expect(arc.points.length).toBe(65)
      expect(arc.intersection.x).toBeCloseTo(
        result.baseline[0].x +
          (result.baseline[1].x - result.baseline[0].x) * arc.ratio,
      )
      expect(arc.intersection.y).toBeCloseTo(
        result.baseline[0].y +
          (result.baseline[1].y - result.baseline[0].y) * arc.ratio,
      )
    }
  })

  it('supports rising and falling trends with correctly interpolated prices', () => {
    const rising = fibonacciArcsGeometryFor(
      [
        { time: bars[1]!.time, price: 100 },
        { time: bars[3]!.time, price: 200 },
      ],
      bars,
      viewport,
      geometry,
      scale,
    )!
    const falling = fibonacciArcsGeometryFor(
      [
        { time: bars[1]!.time, price: 200 },
        { time: bars[3]!.time, price: 100 },
      ],
      bars,
      viewport,
      geometry,
      scale,
    )!

    expect(rising.arcs[0]!.price).toBeCloseTo(138.2)
    expect(rising.arcs[1]!.price).toBeCloseTo(150)
    expect(rising.arcs[2]!.price).toBeCloseTo(161.8)
    expect(falling.arcs[0]!.price).toBeCloseTo(161.8)
    expect(falling.arcs[1]!.price).toBeCloseTo(150)
    expect(falling.arcs[2]!.price).toBeCloseTo(138.2)
  })

  it('recalculates arcs using the active log price scale', () => {
    const logScale = createPriceScale(
      { min: 50, max: 500 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )
    if (!logScale) throw new Error('expected a valid log price scale')
    const result = fibonacciArcsGeometryFor(
      [
        { time: bars[1]!.time, price: 100 },
        { time: bars[3]!.time, price: 400 },
      ],
      bars,
      viewport,
      geometry,
      logScale,
    )!

    expect(result.arcs[1]!.price).toBeCloseTo(200)
  })

  it('retains clipped arc geometry for an offscreen origin', () => {
    const pannedViewport = { ...viewport, rightOffset: 20 }
    const result = fibonacciArcsGeometryFor(
      [
        { time: bars[0]!.time, price: 100 },
        { time: 1_500_000, price: 120 },
      ],
      bars,
      pannedViewport,
      geometry,
      scale,
    )

    expect(result?.baseline[0].x).toBeLessThan(geometry.plotX)
    expect(result?.arcs).toHaveLength(3)
    expect(
      result?.arcs[0]!.points.some((point) => point.x >= geometry.plotX),
    ).toBe(true)
  })

  it('rejects coincident and invalid log anchors', () => {
    expect(
      fibonacciArcsGeometryFor(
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
      fibonacciArcsGeometryFor(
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
