import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import { drawingAnchorToPoint } from './coordinates.js'
import { calculateFibonacciLevelPrice } from './fibonacci.js'
import { hitTestDrawing } from './hitTest.js'
import { layoutTextAnnotation } from './textAnnotation.js'
import type { DrawingObject } from './types.js'

const bars = Array.from({ length: 5 }, (_, i) => ({
  time: i * 60000,
  open: 100 + i,
  high: 104 + i,
  low: 98 + i,
  close: 102 + i,
  volume: 1,
}))
const geometry = computeGeometry(800, 600)
const viewport = { barSpacing: 40, rightOffset: 0 }
const scale = createPriceScale(
  { min: 90, max: 120 },
  100,
  geometry.plotHeight,
  DEFAULT_PRICE_SCALE,
)!
const line: DrawingObject = {
  id: 'line',
  type: 'trendLine',
  anchors: [
    { time: 60000, price: 100 },
    { time: 180000, price: 110 },
  ],
  style: { color: '#f00', lineWidth: 2 },
  locked: false,
  hidden: false,
}

describe('drawing hit testing', () => {
  it('selects text annotation bodies and prioritizes their anchor', () => {
    const annotation: DrawingObject = {
      id: 'text-note',
      type: 'text',
      anchors: [{ time: 120_000, price: 110 }],
      style: { color: '#ffab00', lineWidth: 1 },
      text: 'Support level',
      locked: false,
      hidden: false,
    }
    const point = drawingAnchorToPoint(
      annotation.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const layout = layoutTextAnnotation(annotation.text!)

    expect(
      hitTestDrawing(
        point.x + layout.width / 2,
        point.y + layout.height / 2,
        [annotation],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'text-note', anchorIndex: null })
    expect(
      hitTestDrawing(
        point.x,
        point.y,
        [annotation],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'text-note', anchorIndex: 0 })
    expect(
      hitTestDrawing(
        point.x + layout.width + 20,
        point.y + layout.height + 20,
        [annotation],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
  })

  it('hits marker bodies beyond the anchor handle and tests all marker types', () => {
    const markerTypes = [
      'starMarker',
      'flagMarker',
      'circleMarker',
      'arrowMarker',
    ] as const
    for (const type of markerTypes) {
      const marker: DrawingObject = {
        id: type,
        type,
        anchors: [{ time: 120_000, price: 110 }],
        style: { color: '#f00', lineWidth: 1.5 },
        locked: false,
        hidden: false,
      }
      const point = drawingAnchorToPoint(
        marker.anchors[0]!,
        bars,
        viewport,
        geometry,
        scale,
      )!
      expect(
        hitTestDrawing(
          point.x + 10,
          point.y,
          [marker],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: type, anchorIndex: null })
      expect(
        hitTestDrawing(
          point.x,
          point.y,
          [marker],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: type, anchorIndex: 0 })
      expect(
        hitTestDrawing(
          point.x + 15,
          point.y,
          [marker],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toBeNull()
    }
  })

  it('hits the Price range body and prioritizes its two endpoint handles', () => {
    const range: DrawingObject = {
      id: 'price-range',
      type: 'priceRange',
      anchors: [
        { time: 60_000, price: 100 },
        { time: 240_000, price: 112 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const first = drawingAnchorToPoint(
      range.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const second = drawingAnchorToPoint(
      range.anchors[1]!,
      bars,
      viewport,
      geometry,
      scale,
    )!

    expect(
      hitTestDrawing(
        (first.x + second.x) / 2,
        (first.y + second.y) / 2,
        [range],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'price-range', anchorIndex: null })
    expect(
      hitTestDrawing(
        first.x,
        first.y,
        [range],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'price-range', anchorIndex: 0 })
    expect(
      hitTestDrawing(
        second.x,
        second.y,
        [range],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'price-range', anchorIndex: 1 })
  })

  it('prioritizes endpoint handles, then selects the nearest visible line body', () => {
    const a = {
      x: geometry.plotX + geometry.plotWidth - 3 * viewport.barSpacing,
      y: scale.toY(100),
    }
    expect(
      hitTestDrawing(a.x, a.y, [line], bars, viewport, geometry, scale),
    ).toEqual({ objectId: 'line', anchorIndex: 0 })
    const middle = {
      x: a.x + viewport.barSpacing,
      y: (scale.toY(100) + scale.toY(110)) / 2,
    }
    expect(
      hitTestDrawing(
        middle.x,
        middle.y,
        [line],
        bars,
        viewport,
        geometry,
        scale,
      )?.objectId,
    ).toBe('line')
  })
  it('skips hidden objects and misses outside the price pane', () => {
    expect(
      hitTestDrawing(
        geometry.plotX + 100,
        100,
        [{ ...line, hidden: true }],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    expect(
      hitTestDrawing(
        geometry.plotX + 100,
        geometry.plotHeight + 1,
        [line],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
  })
  it('hits the complete rectangle border and horizontal span', () => {
    const rect = { ...line, type: 'rectangle' as const }
    const p = {
      x: geometry.plotX + geometry.plotWidth - 2 * viewport.barSpacing,
      y: scale.toY(100),
    }
    expect(
      hitTestDrawing(p.x, p.y, [rect], bars, viewport, geometry, scale)
        ?.objectId,
    ).toBe('line')
    expect(
      hitTestDrawing(
        p.x,
        scale.toY(100),
        [{ ...line, type: 'horizontalLine', anchors: [line.anchors[0]!] }],
        bars,
        viewport,
        geometry,
        scale,
      )?.objectId,
    ).toBe('line')
  })

  it('hits visible Fib levels as one object and keeps endpoint handles', () => {
    const fib: DrawingObject = {
      ...line,
      id: 'fib',
      type: 'fibonacciRetracement',
      fibLevels: [
        { coefficient: 0, visible: true, label: '', color: null },
        { coefficient: 0.5, visible: true, label: '', color: null },
        { coefficient: 1, visible: false, label: '', color: null },
      ],
    }
    const midpointPrice = calculateFibonacciLevelPrice(
      fib.anchors[0]!.price,
      fib.anchors[1]!.price,
      0.5,
      scale.mode,
    )!
    const start = drawingAnchorToPoint(
      fib.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const end = drawingAnchorToPoint(
      fib.anchors[1]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const middleX = (start.x + end.x) / 2
    const middleY = scale.toY(midpointPrice)

    expect(
      hitTestDrawing(middleX, middleY, [fib], bars, viewport, geometry, scale),
    ).toEqual({ objectId: 'fib', anchorIndex: null })
    expect(
      hitTestDrawing(start.x, start.y, [fib], bars, viewport, geometry, scale),
    ).toEqual({ objectId: 'fib', anchorIndex: 0 })
    expect(
      hitTestDrawing(
        start.x - 30,
        middleY,
        [fib],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
  })

  it('does not hit Fib levels that are hidden individually or with hide-all', () => {
    const fib: DrawingObject = {
      ...line,
      id: 'fib',
      type: 'fibonacciRetracement',
      fibLevels: [{ coefficient: 0.5, visible: false, label: '', color: null }],
    }
    const midpointPrice = calculateFibonacciLevelPrice(
      fib.anchors[0]!.price,
      fib.anchors[1]!.price,
      0.5,
      scale.mode,
    )!
    const start = drawingAnchorToPoint(
      fib.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const end = drawingAnchorToPoint(
      fib.anchors[1]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const x = (start.x + end.x) / 2
    const y = scale.toY(midpointPrice)

    expect(
      hitTestDrawing(x, y, [fib], bars, viewport, geometry, scale),
    ).toBeNull()
    expect(
      hitTestDrawing(x, y, [fib], bars, viewport, geometry, scale, 8, true),
    ).toBeNull()
  })
})
