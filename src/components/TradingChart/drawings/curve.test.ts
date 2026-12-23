import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import {
  CURVE_SEGMENTS,
  curvePointsFor,
  quadraticCurvePointsFor,
} from './curve.js'

const bars = Array.from({ length: 5 }, (_, index) => ({
  time: index * 60_000,
  open: 100,
  high: 220,
  low: 50,
  close: 120,
  volume: 1,
}))
const geometry = computeGeometry(800, 600)
const viewport = { barSpacing: 40, rightOffset: 0 }

describe('Curve geometry', () => {
  it('samples the exact start and end with the control point bending the path', () => {
    const start = { x: 0, y: 0 }
    const control = { x: 50, y: 100 }
    const end = { x: 100, y: 0 }
    const points = quadraticCurvePointsFor(start, control, end)!
    expect(points).toHaveLength(CURVE_SEGMENTS + 1)
    expect(points[0]).toEqual(start)
    expect(points.at(-1)).toEqual(end)
    expect(points[CURVE_SEGMENTS / 2]).toEqual({ x: 50, y: 50 })
  })

  it('projects the same raw anchors through different chart transforms', () => {
    const anchors = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[3]!.time, price: 150 },
      { time: bars[2]!.time, price: 220 },
    ]
    const regularScale = createPriceScale(
      { min: 50, max: 250 },
      100,
      geometry.plotHeight,
      DEFAULT_PRICE_SCALE,
    )!
    const percentScale = createPriceScale(
      { min: 50, max: 250 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'percent' },
    )!
    const regular = curvePointsFor(
      anchors,
      bars,
      viewport,
      geometry,
      regularScale,
    )!
    const percent = curvePointsFor(
      anchors,
      bars,
      { ...viewport, barSpacing: 24, rightOffset: 1 },
      geometry,
      percentScale,
    )!
    expect(regular[0]).not.toEqual(percent[0])
    expect(regular.at(-1)).not.toEqual(percent.at(-1))
    expect(regular[0]).not.toEqual(regular.at(-1))
  })

  it('rejects missing, invalid and non-positive log anchors', () => {
    const scale = createPriceScale(
      { min: 50, max: 250 },
      100,
      geometry.plotHeight,
      DEFAULT_PRICE_SCALE,
    )!
    const valid = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[3]!.time, price: 150 },
      { time: bars[2]!.time, price: 220 },
    ]
    expect(
      curvePointsFor(valid.slice(0, 2), bars, viewport, geometry, scale),
    ).toBeNull()
    expect(
      curvePointsFor(
        [{ ...valid[0]!, price: Number.NaN }, valid[1]!, valid[2]!],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    const logScale = createPriceScale(
      { min: 1, max: 250 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )!
    expect(
      curvePointsFor(
        [valid[0]!, { ...valid[1]!, price: 0 }, valid[2]!],
        bars,
        viewport,
        geometry,
        logScale,
      ),
    ).toBeNull()
    expect(
      quadraticCurvePointsFor(
        { x: 0, y: 0 },
        { x: 50, y: 100 },
        { x: 100, y: 0 },
        1,
      ),
    ).toBeNull()
  })
})
