import { describe, expect, it } from 'vitest'
import { computeGeometry } from '../renderer.js'
import { barCentreX, createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import { drawingAnchorToPoint } from './coordinates.js'
import { calculateFibonacciLevelPrice } from './fibonacci.js'
import { fibonacciFanPathsFor } from './fibonacciFan.js'
import { hitTestDrawing } from './hitTest.js'
import { layoutTextAnnotation } from './textAnnotation.js'
import { calculatePositionMetrics } from './positionMetrics.js'
import { calculateAnchoredVwap } from './anchoredVwap.js'
import { pitchforkGeometry } from './pitchfork.js'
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
  it('selects a Vertical line across the plot and uses a centered time handle', () => {
    const vertical: DrawingObject = {
      id: 'vertical-line',
      type: 'verticalLine',
      anchors: [{ time: 120_000, price: 100 }],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const point = drawingAnchorToPoint(
      vertical.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(
      hitTestDrawing(
        point.x,
        geometry.plotHeight * 0.2,
        [vertical],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'vertical-line', anchorIndex: null })
    expect(
      hitTestDrawing(
        point.x,
        geometry.plotHeight / 2,
        [vertical],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'vertical-line', anchorIndex: 0 })
    expect(
      hitTestDrawing(
        point.x + 20,
        geometry.plotHeight / 2,
        [vertical],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
  })

  it('selects either Cross line arm as one object and prioritizes its handle', () => {
    const cross: DrawingObject = {
      id: 'cross-line',
      type: 'crossLine',
      anchors: [{ time: 120_000, price: 105 }],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const point = drawingAnchorToPoint(
      cross.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(
      hitTestDrawing(
        geometry.plotX + 12,
        point.y,
        [cross],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'cross-line', anchorIndex: null })
    expect(
      hitTestDrawing(
        point.x,
        geometry.plotHeight - 12,
        [cross],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'cross-line', anchorIndex: null })
    expect(
      hitTestDrawing(
        point.x,
        point.y,
        [cross],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'cross-line', anchorIndex: 0 })
  })

  it('hits an Extended line at both projected edges and preserves endpoints', () => {
    const extended: DrawingObject = {
      id: 'extended-line',
      type: 'extendedLine',
      anchors: [
        { time: 60_000, price: 100 },
        { time: 180_000, price: 101 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const first = drawingAnchorToPoint(
      extended.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const second = drawingAnchorToPoint(
      extended.anchors[1]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const slope = (second.y - first.y) / (second.x - first.x)
    for (const x of [
      geometry.plotX + 12,
      geometry.plotX + geometry.plotWidth - 12,
    ]) {
      const y = first.y + (x - first.x) * slope
      expect(
        hitTestDrawing(x, y, [extended], bars, viewport, geometry, scale),
      ).toEqual({ objectId: 'extended-line', anchorIndex: null })
    }
    expect(
      hitTestDrawing(
        first.x,
        first.y,
        [extended],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'extended-line', anchorIndex: 0 })
    expect(
      hitTestDrawing(
        second.x,
        second.y,
        [extended],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'extended-line', anchorIndex: 1 })

    const vertical = {
      ...extended,
      id: 'extended-vertical',
      anchors: [
        extended.anchors[0]!,
        { time: extended.anchors[0]!.time, price: 110 },
      ],
    }
    const verticalPoint = drawingAnchorToPoint(
      vertical.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(
      hitTestDrawing(
        verticalPoint.x,
        geometry.plotHeight * 0.75,
        [vertical],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'extended-vertical', anchorIndex: null })
  })

  it('hits a Parallel Channel band and its three anchors', () => {
    const channel: DrawingObject = {
      id: 'parallel-channel',
      type: 'parallelChannel',
      anchors: [
        { time: 60_000, price: 100 },
        { time: 240_000, price: 110 },
        { time: 180_000, price: 115 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const points = channel.anchors.map((anchor) =>
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
    )
    const baseline = points[0]!
    const end = points[1]!
    const widthPoint = points[2]!
    const middle = {
      x: (baseline.x + end.x + widthPoint.x) / 3,
      y: (baseline.y + end.y + widthPoint.y) / 3,
    }
    expect(
      hitTestDrawing(
        middle.x,
        middle.y,
        [channel],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'parallel-channel', anchorIndex: null })
    for (const [index, point] of points.entries())
      expect(
        hitTestDrawing(
          point!.x,
          point!.y,
          [channel],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: 'parallel-channel', anchorIndex: index })
  })

  it('hits all three Triangle pattern edges and anchors', () => {
    const triangle: DrawingObject = {
      id: 'triangle-pattern',
      type: 'trianglePattern',
      anchors: [
        { time: 60_000, price: 100 },
        { time: 240_000, price: 110 },
        { time: 180_000, price: 115 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const points = triangle.anchors.map((anchor) =>
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
    )
    for (let index = 0; index < 3; index++) {
      const first = points[index]!
      const second = points[(index + 1) % 3]!
      const midpoint = {
        x: (first.x + second.x) / 2,
        y: (first.y + second.y) / 2,
      }
      expect(
        hitTestDrawing(
          midpoint.x,
          midpoint.y,
          [triangle],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: 'triangle-pattern', anchorIndex: null })
      expect(
        hitTestDrawing(
          first.x,
          first.y,
          [triangle],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: 'triangle-pattern', anchorIndex: index })
    }
  })

  it("hits Andrews' Pitchfork median, parallel boundaries and anchors", () => {
    const pitchfork: DrawingObject = {
      id: 'pitchfork-1',
      type: 'pitchfork',
      anchors: [
        { time: bars[0]!.time, price: 100 },
        { time: bars[2]!.time, price: 110 },
        { time: bars[3]!.time, price: 90 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const points = pitchfork.anchors
      .map((anchor) =>
        drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
      )
      .filter((point): point is { x: number; y: number } => point !== null)
    for (let index = 0; index < points.length; index++)
      expect(
        hitTestDrawing(
          points[index]!.x,
          points[index]!.y,
          [pitchfork],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: pitchfork.id, anchorIndex: index })
    const fork = pitchforkGeometry(points, geometry)!
    for (const segment of [fork.median, fork.upper, fork.lower]) {
      expect(segment).not.toBeNull()
      const midpoint = {
        x: (segment![0].x + segment![1].x) / 2,
        y: (segment![0].y + segment![1].y) / 2,
      }
      expect(
        hitTestDrawing(
          midpoint.x,
          midpoint.y,
          [pitchfork],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: pitchfork.id, anchorIndex: null })
    }
  })

  it('hits the Head and Shoulders outline, neckline and all five anchors', () => {
    const pattern: DrawingObject = {
      id: 'head-and-shoulders',
      type: 'headAndShouldersPattern',
      anchors: [
        { time: 0, price: 110 },
        { time: 60_000, price: 100 },
        { time: 120_000, price: 115 },
        { time: 180_000, price: 102 },
        { time: 240_000, price: 112 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const points = pattern.anchors.map((anchor) =>
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
    )
    const path = (from: number, to: number) => ({
      x: (points[from]!.x + points[to]!.x) / 2,
      y: (points[from]!.y + points[to]!.y) / 2,
    })
    for (let index = 0; index < points.length; index++)
      expect(
        hitTestDrawing(
          points[index]!.x,
          points[index]!.y,
          [pattern],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: pattern.id, anchorIndex: index })
    for (const [from, to] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [1, 3],
    ]) {
      const point = path(from!, to!)
      expect(
        hitTestDrawing(
          point.x,
          point.y,
          [pattern],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: pattern.id, anchorIndex: null })
    }
  })

  it('hits Double Top/Bottom outlines, neckline rays and all three anchors', () => {
    const pattern: DrawingObject = {
      id: 'double-top-bottom',
      type: 'doubleTopBottomPattern',
      anchors: [
        { time: 0, price: 110 },
        { time: 120_000, price: 100 },
        { time: 240_000, price: 108 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const points = pattern.anchors.map((anchor) =>
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
    )
    for (let index = 0; index < points.length; index++)
      expect(
        hitTestDrawing(
          points[index]!.x,
          points[index]!.y,
          [pattern],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: pattern.id, anchorIndex: index })
    const outlinePoint = {
      x: (points[1]!.x + points[2]!.x) / 2,
      y: (points[1]!.y + points[2]!.y) / 2,
    }
    expect(
      hitTestDrawing(
        outlinePoint.x,
        outlinePoint.y,
        [pattern],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: pattern.id, anchorIndex: null })
    const necklinePoint = {
      x: (points[1]!.x + geometry.plotX + geometry.plotWidth) / 2,
      y: points[1]!.y,
    }
    expect(
      hitTestDrawing(
        necklinePoint.x,
        necklinePoint.y,
        [pattern],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: pattern.id, anchorIndex: null })
  })

  it('hits Elliott Impulse Wave segments and six pivot handles', () => {
    const wave: DrawingObject = {
      id: 'elliott-wave',
      type: 'elliottImpulseWave',
      anchors: Array.from({ length: 6 }, (_, index) => ({
        time: index * 48_000,
        price: 100 + (index % 2 === 0 ? 10 : -8),
      })),
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const points = wave.anchors.map((anchor) =>
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
    )
    for (let index = 0; index < 6; index++) {
      const point = points[index]!
      if (
        point.x < geometry.plotX ||
        point.x > geometry.plotX + geometry.plotWidth
      )
        continue
      expect(
        hitTestDrawing(
          point.x,
          point.y,
          [wave],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: wave.id, anchorIndex: index })
    }
    const segmentMidpoint = {
      x: (points[2]!.x + points[3]!.x) / 2,
      y: (points[2]!.y + points[3]!.y) / 2,
    }
    expect(
      hitTestDrawing(
        segmentMidpoint.x,
        segmentMidpoint.y,
        [wave],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: wave.id, anchorIndex: null })
  })

  it('hits Elliott Correction Wave segments and four pivot handles', () => {
    const wave: DrawingObject = {
      id: 'elliott-correction-wave',
      type: 'elliottCorrectionWave',
      anchors: Array.from({ length: 4 }, (_, index) => ({
        time: index * 60_000,
        price: 100 + (index % 2 === 0 ? 10 : -8),
      })),
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const points = wave.anchors.map((anchor) =>
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
    )
    for (let index = 0; index < points.length; index++)
      expect(
        hitTestDrawing(
          points[index]!.x,
          points[index]!.y,
          [wave],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: wave.id, anchorIndex: index })
    const midpoint = {
      x: (points[1]!.x + points[2]!.x) / 2,
      y: (points[1]!.y + points[2]!.y) / 2,
    }
    expect(
      hitTestDrawing(
        midpoint.x,
        midpoint.y,
        [wave],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: wave.id, anchorIndex: null })
  })

  it('hits Ellipse interior and outline but not empty bounding-box corners', () => {
    const ellipse: DrawingObject = {
      id: 'ellipse',
      type: 'ellipse',
      anchors: [
        { time: 60_000, price: 101 },
        { time: 240_000, price: 115 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const first = drawingAnchorToPoint(
      ellipse.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const second = drawingAnchorToPoint(
      ellipse.anchors[1]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const center = {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
    }
    expect(
      hitTestDrawing(
        center.x,
        center.y,
        [ellipse],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'ellipse', anchorIndex: null })
    expect(
      hitTestDrawing(
        center.x,
        Math.min(first.y, second.y),
        [ellipse],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'ellipse', anchorIndex: null })
    const corner = {
      x: Math.min(first.x, second.x) + Math.abs(second.x - first.x) * 0.08,
      y: Math.min(first.y, second.y) + Math.abs(second.y - first.y) * 0.08,
    }
    expect(
      hitTestDrawing(
        corner.x,
        corner.y,
        [ellipse],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    const outside = {
      x: center.x + Math.abs(second.x - first.x) / 2 + 12,
      y: center.y,
    }
    expect(
      hitTestDrawing(
        outside.x,
        outside.y,
        [ellipse],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    expect(
      hitTestDrawing(
        first.x,
        first.y,
        [ellipse],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'ellipse', anchorIndex: 0 })
    expect(
      hitTestDrawing(
        second.x,
        second.y,
        [ellipse],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'ellipse', anchorIndex: 1 })
  })

  it('hits Long/Short position zones and preserves entry/stop handles', () => {
    const position: DrawingObject = {
      id: 'long-position',
      type: 'longPosition',
      anchors: [
        { time: 60_000, price: 100 },
        { time: 180_000, price: 95 },
      ],
      style: { color: '#2962ff', lineWidth: 1.5 },
      locked: false,
      hidden: false,
    }
    const entryPoint = drawingAnchorToPoint(
      position.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const stopPoint = drawingAnchorToPoint(
      position.anchors[1]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const metrics = calculatePositionMetrics('long', 100, 95)!
    const targetPoint = drawingAnchorToPoint(
      { time: position.anchors[1]!.time, price: metrics.targetPrice },
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(
      hitTestDrawing(
        (entryPoint.x + stopPoint.x) / 2,
        (entryPoint.y + targetPoint.y) / 2,
        [position],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'long-position', anchorIndex: null })
    expect(
      hitTestDrawing(
        entryPoint.x,
        entryPoint.y,
        [position],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'long-position', anchorIndex: 0 })
    expect(
      hitTestDrawing(
        stopPoint.x,
        stopPoint.y,
        [position],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'long-position', anchorIndex: 1 })

    const short = {
      ...position,
      id: 'short-position',
      type: 'shortPosition' as const,
      anchors: [
        position.anchors[0]!,
        { time: position.anchors[1]!.time, price: 105 },
      ],
    }
    const shortMetrics = calculatePositionMetrics('short', 100, 105)!
    const shortTarget = drawingAnchorToPoint(
      { time: short.anchors[1]!.time, price: shortMetrics.targetPrice },
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(
      hitTestDrawing(
        (entryPoint.x + stopPoint.x) / 2,
        (entryPoint.y + shortTarget.y) / 2,
        [short],
        bars,
        viewport,
        geometry,
        scale,
      )?.objectId,
    ).toBe('short-position')
  })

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

  it('hits Date and Price Range body and its corner anchors', () => {
    const range: DrawingObject = {
      id: 'date-price-range',
      type: 'datePriceRange',
      anchors: [
        { time: 60_000, price: 110 },
        { time: 180_000, price: 95 },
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
    ).toEqual({ objectId: 'date-price-range', anchorIndex: null })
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
    ).toEqual({ objectId: 'date-price-range', anchorIndex: 0 })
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
    ).toEqual({ objectId: 'date-price-range', anchorIndex: 1 })
    expect(
      hitTestDrawing(
        first.x + 200,
        first.y + 100,
        [range],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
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

  it('hits Fibonacci Extension levels and all three anchor handles', () => {
    const extension: DrawingObject = {
      ...line,
      id: 'extension',
      type: 'fibonacciExtension',
      anchors: [
        { time: 60_000, price: 100 },
        { time: 120_000, price: 120 },
        { time: 180_000, price: 110 },
      ],
    }
    const pullback = drawingAnchorToPoint(
      extension.anchors[2]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(
      hitTestDrawing(
        pullback.x + 24,
        scale.toY(110),
        [extension],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'extension', anchorIndex: null })
    for (const [index, anchor] of extension.anchors.entries()) {
      const point = drawingAnchorToPoint(
        anchor,
        bars,
        viewport,
        geometry,
        scale,
      )!
      expect(
        hitTestDrawing(
          point.x,
          point.y,
          [extension],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: 'extension', anchorIndex: index })
    }
    expect(
      hitTestDrawing(
        pullback.x - 24,
        scale.toY(110),
        [extension],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
  })

  it('hits Fibonacci Fan rays and both anchor handles', () => {
    const fan: DrawingObject = {
      ...line,
      id: 'fan',
      type: 'fibonacciFan',
      anchors: [
        { time: 60_000, price: 100 },
        { time: 240_000, price: 120 },
      ],
    }
    const [path] = fibonacciFanPathsFor(
      fan.anchors,
      bars,
      viewport,
      geometry,
      scale,
    )
    const [start, end] = path!.segment
    expect(
      hitTestDrawing(
        (start.x + end.x) / 2,
        (start.y + end.y) / 2,
        [fan],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'fan', anchorIndex: null })
    for (const [anchorIndex, anchor] of fan.anchors.entries()) {
      const point = drawingAnchorToPoint(
        anchor,
        bars,
        viewport,
        geometry,
        scale,
      )!
      expect(
        hitTestDrawing(
          point.x,
          point.y,
          [fan],
          bars,
          viewport,
          geometry,
          scale,
        ),
      ).toEqual({ objectId: 'fan', anchorIndex })
    }
  })

  it('hits Fibonacci Time Zones at projected source-bar indices', () => {
    const zones: DrawingObject = {
      ...line,
      id: 'fibonacci-time-zones',
      type: 'fibonacciTimeZones',
      anchors: [
        { time: bars[1]!.time, price: 100 },
        { time: bars[2]!.time, price: 110 },
      ],
    }
    const projectedIndex = 3
    const x =
      geometry.plotX +
      barCentreX(projectedIndex, bars.length - 1, viewport, geometry.plotWidth)
    expect(
      hitTestDrawing(
        x,
        geometry.plotHeight * 0.75,
        [zones],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'fibonacci-time-zones', anchorIndex: null })
    expect(
      hitTestDrawing(
        x,
        geometry.plotHeight * 0.75,
        [zones],
        bars,
        viewport,
        geometry,
        scale,
        8,
        true,
      ),
    ).toBeNull()
  })

  it('hits Anchored VWAP curve segments and respects hidden state', () => {
    const anchor = { time: 60_000, price: bars[1]!.close }
    const vwap: DrawingObject = {
      ...line,
      id: 'anchored-vwap',
      type: 'anchoredVwap',
      anchors: [anchor],
    }
    const curve = calculateAnchoredVwap(bars, anchor.time).map((item) =>
      drawingAnchorToPoint(
        { time: item.time, price: item.value },
        bars,
        viewport,
        geometry,
        scale,
      )!,
    )
    const midpoint = {
      x: (curve[0]!.x + curve[1]!.x) / 2,
      y: (curve[0]!.y + curve[1]!.y) / 2,
    }
    expect(
      hitTestDrawing(
        midpoint.x,
        midpoint.y,
        [vwap],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'anchored-vwap', anchorIndex: null })
    const handle = drawingAnchorToPoint(
      anchor,
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(
      hitTestDrawing(
        handle.x,
        handle.y,
        [vwap],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'anchored-vwap', anchorIndex: 0 })
    expect(
      hitTestDrawing(
        midpoint.x,
        midpoint.y,
        [{ ...vwap, hidden: true }],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    expect(
      hitTestDrawing(
        midpoint.x,
        midpoint.y,
        [vwap],
        bars,
        viewport,
        geometry,
        scale,
        8,
        true,
      ),
    ).toBeNull()
  })

  it('hits the body and anchors of a Fixed Range Volume Profile', () => {
    const profile: DrawingObject = {
      ...line,
      id: 'fixed-profile',
      type: 'fixedRangeVolumeProfile',
      anchors: [
        { time: 60_000, price: 100 },
        { time: 180_000, price: 110 },
      ],
    }
    const first = drawingAnchorToPoint(
      profile.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const second = drawingAnchorToPoint(
      profile.anchors[1]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(
      hitTestDrawing(
        (first.x + second.x) / 2,
        (first.y + second.y) / 2,
        [profile],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'fixed-profile', anchorIndex: null })
    expect(
      hitTestDrawing(
        first.x,
        first.y,
        [profile],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'fixed-profile', anchorIndex: 0 })
  })

  it('hits a Horizontal Ray only at or right of its one anchor', () => {
    const horizontalRay: DrawingObject = {
      ...line,
      id: 'horizontal-ray',
      type: 'horizontalRay',
      anchors: [{ time: 120_000, price: 105 }],
    }
    const anchor = drawingAnchorToPoint(
      horizontalRay.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const endX = geometry.plotX + geometry.plotWidth
    expect(
      hitTestDrawing(
        anchor.x + 30,
        anchor.y,
        [horizontalRay],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'horizontal-ray', anchorIndex: null })
    expect(
      hitTestDrawing(
        anchor.x,
        anchor.y,
        [horizontalRay],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toEqual({ objectId: 'horizontal-ray', anchorIndex: 0 })
    expect(
      hitTestDrawing(
        anchor.x - 24,
        anchor.y,
        [horizontalRay],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    expect(
      hitTestDrawing(
        anchor.x + 30,
        anchor.y,
        [{ ...horizontalRay, hidden: true }],
        bars,
        viewport,
        geometry,
        scale,
      ),
    ).toBeNull()
    expect(endX).toBeGreaterThan(anchor.x)
  })
})
