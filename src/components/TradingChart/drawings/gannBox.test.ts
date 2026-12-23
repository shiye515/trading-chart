import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import { gannBoxGeometryFor, GANN_BOX_RATIOS } from './gannBox.js'
import type { DrawingAnchor } from './types.js'

const bars = Array.from({ length: 5 }, (_, index) => ({
  time: index * 60_000,
  open: 100,
  high: 200,
  low: 50,
  close: 120,
  volume: 10,
}))
const geometry = computeGeometry(800, 600)
const viewport = { barSpacing: 40, rightOffset: 0 }
const scale = createPriceScale(
  { min: 50, max: 500 },
  100,
  geometry.plotHeight,
  DEFAULT_PRICE_SCALE,
)!

describe('Gann Box geometry', () => {
  it('draws nine levels that divide the anchor ranges into eight sections', () => {
    const anchors: DrawingAnchor[] = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[4]!.time, price: 180 },
    ]
    const box = gannBoxGeometryFor(anchors, bars, viewport, geometry, scale)!

    expect(GANN_BOX_RATIOS).toEqual([
      0,
      1 / 8,
      1 / 4,
      3 / 8,
      1 / 2,
      5 / 8,
      3 / 4,
      7 / 8,
      1,
    ])
    expect(box.timeLevels).toHaveLength(9)
    expect(box.priceLevels).toHaveLength(9)
    expect(box.priceLevels[0]!.price).toBeCloseTo(100)
    expect(box.priceLevels[4]!.price).toBeCloseTo(140)
    expect(box.priceLevels[8]!.price).toBeCloseTo(180)
    expect(box.priceLevels[4]!.segment[0].y).toBeCloseTo(
      box.rectangle[0].y + (box.rectangle[3].y - box.rectangle[0].y) / 2,
    )
  })

  it('interpolates price levels in log space', () => {
    const logScale = createPriceScale(
      { min: 10, max: 1000 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )
    if (!logScale) throw new Error('expected a valid log price scale')
    const anchors: DrawingAnchor[] = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[4]!.time, price: 400 },
    ]
    const box = gannBoxGeometryFor(anchors, bars, viewport, geometry, logScale)!
    expect(box.priceLevels[4]!.price).toBeCloseTo(200)
  })

  it('normalizes reversed corners while retaining first-to-second ratios', () => {
    const anchors: DrawingAnchor[] = [
      { time: bars[4]!.time, price: 180 },
      { time: bars[1]!.time, price: 100 },
    ]
    const box = gannBoxGeometryFor(anchors, bars, viewport, geometry, scale)!

    expect(box.rectangle[0].x).toBeLessThan(box.rectangle[1].x)
    expect(box.priceLevels[0]!.price).toBeCloseTo(180)
    expect(box.priceLevels[8]!.price).toBeCloseTo(100)
    expect(box.timeLevels[0]!.segment[0].x).toBeGreaterThan(
      box.timeLevels[8]!.segment[0].x,
    )
  })

  it('rejects zero-width, zero-height and invalid log boxes', () => {
    const origin = { time: bars[1]!.time, price: 100 }
    expect(
      gannBoxGeometryFor(
        [origin, { time: bars[1]!.time, price: 180 }],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    expect(
      gannBoxGeometryFor(
        [origin, { time: bars[4]!.time, price: 100 }],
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
      gannBoxGeometryFor(
        [origin, { time: bars[4]!.time, price: -100 }],
        bars,
        viewport,
        geometry,
        logScale,
      ),
    ).toBeNull()
  })
})
