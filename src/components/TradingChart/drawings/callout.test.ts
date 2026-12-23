import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import { calloutConnectorFor, calloutGeometryFor } from './callout.js'
import {
  layoutTextAnnotation,
  textAnnotationContains,
} from './textAnnotation.js'

const bars = Array.from({ length: 5 }, (_, index) => ({
  time: index * 60_000,
  open: 100,
  high: 200,
  low: 50,
  close: 120,
  volume: 1,
}))
const geometry = computeGeometry(800, 600)
const viewport = { barSpacing: 40, rightOffset: 0 }
const scale = createPriceScale(
  { min: 50, max: 200 },
  100,
  geometry.plotHeight,
  DEFAULT_PRICE_SCALE,
)!
const standardLayout = layoutTextAnnotation('Callout')

describe('Callout geometry', () => {
  it('connects a target to the nearest text-box edge on all four sides', () => {
    const box = { x: 100, y: 100 }
    const centerX = box.x + standardLayout.width / 2
    const centerY = box.y + standardLayout.height / 2
    const cases = [
      { target: { x: 0, y: centerY }, edge: { x: 100, y: centerY } },
      {
        target: { x: 300, y: centerY },
        edge: { x: 100 + standardLayout.width, y: centerY },
      },
      { target: { x: centerX, y: 0 }, edge: { x: centerX, y: 100 } },
      {
        target: { x: centerX, y: 300 },
        edge: { x: centerX, y: 100 + standardLayout.height },
      },
    ]
    for (const { target, edge } of cases) {
      const connector = calloutConnectorFor(target, box, standardLayout)!
      expect(connector[0]).toEqual(target)
      expect(connector[1].x).toBeCloseTo(edge.x)
      expect(connector[1].y).toBeCloseTo(edge.y)
    }
  })

  it('handles overlapping anchors and adapts the text-box size', () => {
    const point = { x: 100, y: 100 }
    const connector = calloutConnectorFor(point, point, standardLayout)!
    expect(connector[1]).toEqual(point)
    const longLayout = layoutTextAnnotation(
      'a long callout message that wraps onto another line',
    )
    expect(longLayout.width).toBeGreaterThan(standardLayout.width)
    expect(longLayout.height).toBeGreaterThan(standardLayout.height)
  })

  it('projects target and box anchors through the active chart scales', () => {
    const result = calloutGeometryFor(
      [
        { time: bars[1]!.time, price: 100 },
        { time: bars[3]!.time, price: 160 },
      ],
      'Risk zone',
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(result.box.width).toBe(layoutTextAnnotation('Risk zone').width)
    expect(result.connector[0]).toEqual(result.target)
    expect(result.connector[1].x).toBeGreaterThanOrEqual(result.box.x)
    expect(result.connector[1].x).toBeLessThanOrEqual(
      result.box.x + result.box.width,
    )
    expect(
      textAnnotationContains(
        result.box.x + result.box.width,
        result.box.y + result.box.height,
        { x: result.box.x, y: result.box.y },
        result.textLayout,
      ),
    ).toBe(true)
  })

  it('rejects missing anchors, empty text and invalid connector geometry', () => {
    expect(
      calloutConnectorFor(
        { x: 0, y: 0 },
        { x: 0, y: 0 },
        { ...standardLayout, width: 0 },
      ),
    ).toBeNull()
    expect(
      calloutGeometryFor(
        [{ time: bars[1]!.time, price: 100 }],
        'missing box',
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    expect(
      calloutGeometryFor(
        [
          { time: bars[1]!.time, price: 100 },
          { time: bars[3]!.time, price: 160 },
        ],
        '   ',
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
  })
})
