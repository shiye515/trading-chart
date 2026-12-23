import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import { doubleCurvePathsFor } from './doubleCurve.js'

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
const scale = createPriceScale(
  { min: 50, max: 250 },
  100,
  geometry.plotHeight,
  DEFAULT_PRICE_SCALE,
)!

describe('Double Curve geometry', () => {
  it('creates two ordered paths with the same endpoints', () => {
    const paths = doubleCurvePathsFor(
      [
        { time: bars[0]!.time, price: 100 },
        { time: bars[4]!.time, price: 100 },
        { time: bars[2]!.time, price: 180 },
        { time: bars[2]!.time, price: 60 },
      ],
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(paths.first[0]).toEqual(paths.second[0])
    expect(paths.first.at(-1)).toEqual(paths.second.at(-1))
    expect(paths.first).toHaveLength(paths.second.length)
  })

  it('bends the two paths independently toward their own control points', () => {
    const paths = doubleCurvePathsFor(
      [
        { time: bars[0]!.time, price: 100 },
        { time: bars[4]!.time, price: 100 },
        { time: bars[2]!.time, price: 180 },
        { time: bars[2]!.time, price: 60 },
      ],
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(paths.first[16]).not.toEqual(paths.second[16])
    expect(paths.first[16]!.y).toBeLessThan(paths.first[0]!.y)
    expect(paths.second[16]!.y).toBeGreaterThan(paths.second[0]!.y)
  })

  it('rejects missing or invalid control points', () => {
    const anchors = [
      { time: bars[0]!.time, price: 100 },
      { time: bars[4]!.time, price: 100 },
      { time: bars[2]!.time, price: 180 },
      { time: bars[2]!.time, price: 60 },
    ]
    expect(
      doubleCurvePathsFor(anchors.slice(0, 3), bars, viewport, geometry, scale),
    ).toBeNull()
    expect(
      doubleCurvePathsFor(
        [...anchors.slice(0, 3), { ...anchors[3]!, price: Number.NaN }],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
  })
})
