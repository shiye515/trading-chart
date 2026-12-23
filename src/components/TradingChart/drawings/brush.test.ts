import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import {
  brushPathLength,
  brushPathPointsFor,
  isBrushStrokeValid,
  shouldAppendBrushPoint,
} from './brush.js'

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

describe('Brush path geometry and sampling', () => {
  it('samples only after the pointer moves at least two CSS pixels', () => {
    const last = { x: 10, y: 10 }
    expect(shouldAppendBrushPoint(last, { x: 11, y: 10 })).toBe(false)
    expect(shouldAppendBrushPoint(last, { x: 12, y: 10 })).toBe(true)
    expect(shouldAppendBrushPoint(last, { x: 10, y: 12 })).toBe(true)
    expect(shouldAppendBrushPoint(last, { x: Number.NaN, y: 10 })).toBe(false)
  })

  it('measures path length and rejects clicks or strokes shorter than eight pixels', () => {
    expect(brushPathLength([{ x: 0, y: 0 }])).toBe(0)
    expect(isBrushStrokeValid([{ x: 0, y: 0 }])).toBe(false)
    expect(
      isBrushStrokeValid([
        { x: 0, y: 0 },
        { x: 7.9, y: 0 },
      ]),
    ).toBe(false)
    expect(
      isBrushStrokeValid([
        { x: 0, y: 0 },
        { x: 8, y: 0 },
      ]),
    ).toBe(true)
    expect(
      brushPathLength([
        { x: 0, y: 0 },
        { x: 3, y: 4 },
      ]),
    ).toBe(5)
  })

  it('projects stored UTC/raw-price anchors through the active scales', () => {
    const anchors = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[2]!.time, price: 140 },
      { time: bars[3]!.time, price: 180 },
    ]
    const points = brushPathPointsFor(anchors, bars, viewport, geometry, scale)
    expect(points).toHaveLength(3)
    expect(points[0]!.x).not.toBe(points[1]!.x)
    expect(points[0]!.y).not.toBe(points[1]!.y)
  })

  it('skips invalid anchors that cannot be projected', () => {
    const points = brushPathPointsFor(
      [
        { time: bars[1]!.time, price: 100 },
        { time: Number.NaN, price: 120 },
        { time: bars[3]!.time, price: 140 },
      ],
      bars,
      viewport,
      geometry,
      scale,
    )
    expect(points).toHaveLength(2)
    expect(points.every((point) => Number.isFinite(point.x + point.y))).toBe(
      true,
    )
  })
})
