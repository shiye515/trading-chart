import { describe, expect, it } from 'vitest'
import { lightTheme } from '../theme.js'
import { formatMeasurementLabel, measureRange } from '../measurement.js'
import { createFake2DContext } from '../../../test/fake2d.js'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import { drawingAnchorToPoint } from './coordinates.js'
import { calculateFibonacciLevelPrice } from './fibonacci.js'
import { fibonacciFanPathsFor } from './fibonacciFan.js'
import { calculateAnchoredVwap } from './anchoredVwap.js'
import type { DrawingAnchor, DrawingObject } from './types.js'
import { layoutTextAnnotation } from './textAnnotation.js'
import {
  calculatePositionMetrics,
  formatPositionLabel,
} from './positionMetrics.js'
import { drawDrawings } from './renderer.js'

const bars = Array.from({ length: 5 }, (_, index) => ({
  time: index * 60_000,
  open: 100 + index,
  high: 104 + index,
  low: 98 + index,
  close: 102 + index,
  volume: 100,
}))
const geometry = computeGeometry(800, 600, 'right')
const scale = createPriceScale(
  { min: 90, max: 120 },
  100,
  geometry.plotHeight,
  DEFAULT_PRICE_SCALE,
)!
const viewport = { barSpacing: 40, rightOffset: 0 }
const object = (
  id: string,
  type: DrawingObject['type'],
  anchors: DrawingObject['anchors'],
  patch: Partial<DrawingObject> = {},
): DrawingObject => ({
  id,
  type,
  anchors,
  style: { color: '#ff0000', lineWidth: 2 },
  locked: false,
  hidden: false,
  ...patch,
})

describe('drawing renderer', () => {
  it('renders Long and Short risk/reward zones and statistics', () => {
    const anchors = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[4]!.time, price: 95 },
    ]
    const longMetrics = calculatePositionMetrics('long', 100, 95)!
    const longContext = createFake2DContext()
    drawDrawings(longContext, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('long-position', 'longPosition', anchors)],
    })
    expect(
      longContext.calls
        .filter((call) => call.op === 'fillRect')
        .map((call) => call.style.fillStyle),
    ).toContain(lightTheme.upColor)
    expect(
      longContext.calls
        .filter((call) => call.op === 'fillRect')
        .map((call) => call.style.fillStyle),
    ).toContain(lightTheme.downColor)
    expect(
      longContext.calls.some(
        (call) =>
          call.op === 'fillText' &&
          call.args[0] === `Long · ${formatPositionLabel(longMetrics)}`,
      ),
    ).toBe(true)
    expect(
      longContext.calls.filter((call) => call.op === 'stroke'),
    ).toHaveLength(3)

    const shortContext = createFake2DContext()
    const shortAnchors = [anchors[0]!, { time: anchors[1]!.time, price: 105 }]
    const shortMetrics = calculatePositionMetrics('short', 100, 105)!
    drawDrawings(shortContext, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('short-position', 'shortPosition', shortAnchors)],
    })
    expect(
      shortContext.calls.some(
        (call) =>
          call.op === 'fillText' &&
          call.args[0] === `Short · ${formatPositionLabel(shortMetrics)}`,
      ),
    ).toBe(true)
    expect(
      shortContext.calls.filter((call) => call.op === 'stroke'),
    ).toHaveLength(3)
  })

  it('renders signed Price range boxes and shared measurement labels', () => {
    const anchors = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[4]!.time, price: 110 },
    ]
    const label = formatMeasurementLabel(
      measureRange(bars, anchors[0]!, anchors[1]!),
    )
    const risingContext = createFake2DContext()
    drawDrawings(risingContext, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('rising-range', 'priceRange', anchors)],
    })
    expect(
      risingContext.calls.some(
        (call) => call.op === 'fillText' && call.args[0] === label,
      ),
    ).toBe(true)
    expect(
      risingContext.calls.find((call) => call.op === 'fill')?.style.fillStyle,
    ).toBe(lightTheme.upColor)

    const fallingContext = createFake2DContext()
    const fallingAnchors = [anchors[1]!, anchors[0]!]
    drawDrawings(fallingContext, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('falling-range', 'priceRange', fallingAnchors)],
    })
    expect(
      fallingContext.calls.find((call) => call.op === 'fill')?.style.fillStyle,
    ).toBe(lightTheme.downColor)
    expect(
      fallingContext.calls.some(
        (call) =>
          call.op === 'fillText' && String(call.args[0]).startsWith('−'),
      ),
    ).toBe(true)
  })

  it('renders absolute UTC date and price bounds for Date and Price Range', () => {
    const range = object('date-price-range', 'datePriceRange', [
      { time: bars[1]!.time, price: 105 },
      { time: bars[4]!.time, price: 98 },
    ])
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [range],
    })
    const label = ctx.calls.find(
      (call) => call.op === 'fillText' && String(call.args[0]).includes(' UTC'),
    )?.args[0]
    expect(label).toContain('1970-01-01 00:01 UTC')
    expect(label).toContain('1970-01-01 00:04 UTC')
    expect(label).toContain('98.00–105.00')
    expect(label).toContain('3 bars')
    expect(label).toContain('Δ 7.00')
  })

  it('renders the anchored VWAP curve, close handle and latest-value label', () => {
    const ctx = createFake2DContext()
    const anchor = { time: bars[2]!.time, price: bars[2]!.close }
    const objectDrawing = object('vwap', 'anchoredVwap', [anchor])
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [objectDrawing],
      selectedId: objectDrawing.id,
    })

    const points = calculateAnchoredVwap(bars, anchor.time)
    expect(points).toHaveLength(3)
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(2)
    expect(ctx.calls.find((call) => call.op === 'fillText')?.args[0]).toBe(
      'AVWAP 104.33',
    )
    expect(
      ctx.calls.some(
        (call) =>
          call.op === 'rect' && call.args[2] === 6 && call.args[3] === 6,
      ),
    ).toBe(true)
  })

  it('draws the Star, Flag, Circle and Arrow marker paths', () => {
    const markerTypes = [
      'starMarker',
      'flagMarker',
      'circleMarker',
      'arrowMarker',
    ] as const
    for (const type of markerTypes) {
      const ctx = createFake2DContext()
      drawDrawings(ctx, {
        bars,
        viewport,
        geometry,
        scale,
        theme: lightTheme,
        objects: [object(type, type, [{ time: bars[2]!.time, price: 110 }])],
      })
      expect(ctx.calls.some((call) => call.op === 'stroke')).toBe(true)
      if (type === 'starMarker')
        expect(ctx.calls.filter((call) => call.op === 'lineTo')).toHaveLength(9)
      if (type === 'flagMarker')
        expect(ctx.calls.filter((call) => call.op === 'lineTo')).toHaveLength(3)
      if (type === 'circleMarker')
        expect(ctx.calls.filter((call) => call.op === 'arc')).toHaveLength(1)
      if (type === 'arrowMarker')
        expect(ctx.calls.filter((call) => call.op === 'lineTo')).toHaveLength(3)
    }
  })

  it('draws wrapped text annotations inside the price plot', () => {
    const ctx = createFake2DContext()
    const text = 'Market structure changed at the next resistance level'
    const layout = layoutTextAnnotation(text)
    const annotation = object(
      'text-note',
      'text',
      [{ time: bars[2]!.time, price: 110 }],
      { text },
    )
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [annotation],
    })

    expect(layout.lines.length).toBeGreaterThan(1)
    expect(
      ctx.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(layout.lines)
    expect(ctx.calls.filter((call) => call.op === 'fillRect')).toHaveLength(1)
    expect(ctx.calls.filter((call) => call.op === 'strokeRect')).toHaveLength(1)
  })

  it('renders a Horizontal Ray from its anchor to the right plot edge', () => {
    const ctx = createFake2DContext()
    const anchor = { time: 120_000, price: 105 }
    const point = drawingAnchorToPoint(anchor, bars, viewport, geometry, scale)!
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('horizontal-ray', 'horizontalRay', [anchor])],
    })

    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(1)
    expect(
      ctx.calls.find((call) => call.op === 'moveTo' && call.args[1] === point.y)
        ?.args[0],
    ).toBeCloseTo(point.x)
    const endpoint = ctx.calls.find(
      (call) => call.op === 'lineTo' && call.args[1] === point.y,
    )
    expect(endpoint?.args[0]).toBeCloseTo(geometry.plotX + geometry.plotWidth)
  })

  it('keeps a Horizontal Ray at its raw price when the price scale changes', () => {
    const anchor = { time: 120_000, price: 105 }
    const regular = createFake2DContext()
    const logarithmic = createFake2DContext()
    const logScale = createPriceScale(
      { min: 20, max: 120 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )!
    const drawing = object('horizontal-ray-scale', 'horizontalRay', [anchor])
    for (const [ctx, currentScale] of [
      [regular, scale],
      [logarithmic, logScale],
    ] as const) {
      drawDrawings(ctx, {
        bars,
        viewport,
        geometry,
        scale: currentScale,
        theme: lightTheme,
        objects: [drawing],
      })
    }
    expect(regular.calls.filter((call) => call.op === 'stroke')).toHaveLength(1)
    expect(
      logarithmic.calls.filter((call) => call.op === 'stroke'),
    ).toHaveLength(1)
    const rayY = (ctx: ReturnType<typeof createFake2DContext>) =>
      ctx.calls.find((call) => call.op === 'lineTo')?.args[1]
    expect(rayY(regular)).toBeCloseTo(scale.toY(anchor.price))
    expect(rayY(logarithmic)).toBeCloseTo(logScale.toY(anchor.price))
  })

  it('renders trend, horizontal, ray, rectangle, and ellipse primitives', () => {
    const ctx = createFake2DContext()
    const drawings = [
      object('trend', 'trendLine', [
        { time: 60_000, price: 101 },
        { time: 180_000, price: 110 },
      ]),
      object('horizontal', 'horizontalLine', [{ time: 120_000, price: 105 }]),
      object('ray', 'ray', [
        { time: 60_000, price: 100 },
        { time: 120_000, price: 110 },
      ]),
      object('rectangle', 'rectangle', [
        { time: 60_000, price: 102 },
        { time: 240_000, price: 115 },
      ]),
      object('ellipse', 'ellipse', [
        { time: 60_000, price: 102 },
        { time: 240_000, price: 115 },
      ]),
    ]
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: drawings,
    })
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(5)
    expect(ctx.calls.filter((call) => call.op === 'rect')).toHaveLength(2)
    expect(ctx.calls.filter((call) => call.op === 'lineTo').length).toBe(3)
    const ellipse = ctx.calls.find((call) => call.op === 'ellipse')
    const first = drawingAnchorToPoint(
      { time: 60_000, price: 102 },
      bars,
      viewport,
      geometry,
      scale,
    )!
    const second = drawingAnchorToPoint(
      { time: 240_000, price: 115 },
      bars,
      viewport,
      geometry,
      scale,
    )!
    expect(ellipse?.args.slice(0, 5)).toEqual([
      (first.x + second.x) / 2,
      (first.y + second.y) / 2,
      Math.abs(first.x - second.x) / 2,
      Math.abs(first.y - second.y) / 2,
      0,
    ])
    expect(ctx.calls.some((call) => call.op === 'clip')).toBe(true)
  })

  it('renders a Vertical line across the plot and centers its handle', () => {
    const vertical: DrawingObject = object('vertical', 'verticalLine', [
      { time: bars[2]!.time, price: 100 },
    ])
    const ctx = createFake2DContext()
    const point = drawingAnchorToPoint(
      vertical.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [vertical],
      selectedId: vertical.id,
    })
    expect(
      ctx.calls.some(
        (call) =>
          call.op === 'moveTo' &&
          call.args[0] === point.x &&
          call.args[1] === 0,
      ),
    ).toBe(true)
    expect(
      ctx.calls.some(
        (call) =>
          call.op === 'lineTo' &&
          call.args[0] === point.x &&
          call.args[1] === geometry.plotHeight,
      ),
    ).toBe(true)
    expect(
      ctx.calls.some(
        (call) =>
          call.op === 'rect' &&
          call.args[0] === point.x - 3 &&
          call.args[1] === geometry.plotHeight / 2 - 3,
      ),
    ).toBe(true)
  })

  it('renders both full-plot Cross line guides at one anchor', () => {
    const cross = object('cross', 'crossLine', [
      { time: bars[2]!.time, price: 107 },
    ])
    const point = drawingAnchorToPoint(
      cross.anchors[0]!,
      bars,
      viewport,
      geometry,
      scale,
    )!
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [cross],
      selectedId: cross.id,
    })
    expect(ctx.calls).toContainEqual(
      expect.objectContaining({
        op: 'moveTo',
        args: [geometry.plotX, point.y],
      }),
    )
    expect(ctx.calls).toContainEqual(
      expect.objectContaining({
        op: 'lineTo',
        args: [geometry.plotX + geometry.plotWidth, point.y],
      }),
    )
    expect(ctx.calls).toContainEqual(
      expect.objectContaining({ op: 'moveTo', args: [point.x, 0] }),
    )
    expect(ctx.calls).toContainEqual(
      expect.objectContaining({
        op: 'lineTo',
        args: [point.x, geometry.plotHeight],
      }),
    )
    expect(ctx.calls).toContainEqual(
      expect.objectContaining({
        op: 'rect',
        args: [point.x - 3, point.y - 3, 6, 6],
      }),
    )
  })

  it('renders a Parallel Channel band, two boundaries and a centerline', () => {
    const anchors = [
      { time: bars[0]!.time, price: 100 },
      { time: bars[4]!.time, price: 110 },
      { time: bars[2]!.time, price: 115 },
    ]
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('parallel-channel', 'parallelChannel', anchors)],
    })
    expect(ctx.calls.filter((call) => call.op === 'fill')).toHaveLength(1)
    expect(ctx.calls.filter((call) => call.op === 'closePath')).toHaveLength(1)
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(3)
    expect(
      ctx.calls.some(
        (call) => call.op === 'setLineDash' && String(call.args[0]) === '4,3',
      ),
    ).toBe(true)
  })

  it("renders Andrews' Pitchfork as three clipped rays", () => {
    const anchors = [
      { time: bars[0]!.time, price: 100 },
      { time: bars[2]!.time, price: 110 },
      { time: bars[3]!.time, price: 90 },
    ]
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('pitchfork-1', 'pitchfork', anchors)],
    })
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(3)
    expect(ctx.calls.filter((call) => call.op === 'lineTo')).toHaveLength(3)
    expect(ctx.calls.filter((call) => call.op === 'closePath')).toHaveLength(0)
  })

  it('renders a closed Triangle pattern outline', () => {
    const anchors = [
      { time: bars[0]!.time, price: 100 },
      { time: bars[4]!.time, price: 110 },
      { time: bars[2]!.time, price: 115 },
    ]
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('triangle-pattern', 'trianglePattern', anchors)],
    })
    expect(ctx.calls.filter((call) => call.op === 'closePath')).toHaveLength(1)
    expect(ctx.calls.filter((call) => call.op === 'lineTo')).toHaveLength(2)
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(1)
  })

  it('renders the five-pivot Head and Shoulders outline and dashed neckline', () => {
    const anchors = [
      { time: bars[0]!.time, price: 110 },
      { time: bars[1]!.time, price: 100 },
      { time: bars[2]!.time, price: 125 },
      { time: bars[3]!.time, price: 102 },
      { time: bars[4]!.time, price: 112 },
    ]
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [
        object('head-and-shoulders', 'headAndShouldersPattern', anchors),
      ],
    })
    expect(ctx.calls.filter((call) => call.op === 'closePath')).toHaveLength(0)
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(2)
    expect(ctx.calls.filter((call) => call.op === 'lineTo')).toHaveLength(5)
    expect(
      ctx.calls.some(
        (call) => call.op === 'setLineDash' && String(call.args[0]) === '4,3',
      ),
    ).toBe(true)
  })

  it('renders Elliott Impulse Wave segments and their 0–5 labels', () => {
    const anchors = Array.from({ length: 6 }, (_, index) => ({
      time: index * 48_000,
      price: 100 + (index % 2 === 0 ? 10 : -8),
    }))
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('elliott-wave', 'elliottImpulseWave', anchors)],
    })
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(5)
    expect(
      ctx.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['0', '1', '2', '3', '4', '5'])

    const preview = createFake2DContext()
    drawDrawings(preview, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [],
      preview: { type: 'elliottImpulseWave', anchors: anchors.slice(0, 3) },
    })
    expect(preview.calls.filter((call) => call.op === 'stroke')).toHaveLength(2)
    expect(
      preview.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['0', '1', '2'])
  })

  it('renders Elliott Correction Wave segments and 0/A/B/C labels', () => {
    const anchors = Array.from({ length: 4 }, (_, index) => ({
      time: index * 60_000,
      price: 100 + (index % 2 === 0 ? 10 : -8),
    }))
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('elliott-correction', 'elliottCorrectionWave', anchors)],
    })
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(3)
    expect(
      ctx.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['0', 'A', 'B', 'C'])

    const preview = createFake2DContext()
    drawDrawings(preview, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [],
      preview: { type: 'elliottCorrectionWave', anchors: anchors.slice(0, 2) },
    })
    expect(preview.calls.filter((call) => call.op === 'stroke')).toHaveLength(1)
    expect(
      preview.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['0', 'A'])
  })

  it('renders Double Top and Double Bottom outlines, rays and labels', () => {
    const topAnchors = [
      { time: bars[0]!.time, price: 110 },
      { time: bars[2]!.time, price: 100 },
      { time: bars[4]!.time, price: 108 },
    ] as const
    const top = createFake2DContext()
    drawDrawings(top, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('double-top', 'doubleTopBottomPattern', topAnchors)],
    })
    expect(top.calls.filter((call) => call.op === 'stroke')).toHaveLength(3)
    expect(
      top.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['Double Top'])
    expect(
      top.calls.some(
        (call) =>
          call.op === 'lineTo' &&
          call.args[0] === geometry.plotX + geometry.plotWidth,
      ),
    ).toBe(true)

    const bottom = createFake2DContext()
    drawDrawings(bottom, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [
        object('double-bottom', 'doubleTopBottomPattern', [
          { time: bars[0]!.time, price: 90 },
          { time: bars[2]!.time, price: 100 },
          { time: bars[4]!.time, price: 92 },
        ]),
      ],
    })
    expect(
      bottom.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['Double Bottom'])

    const unclassified = createFake2DContext()
    drawDrawings(unclassified, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [
        object('unclassified', 'doubleTopBottomPattern', [
          { time: bars[0]!.time, price: 110 },
          { time: bars[2]!.time, price: 100 },
          { time: bars[4]!.time, price: 90 },
        ]),
      ],
    })
    expect(
      unclassified.calls.filter((call) => call.op === 'stroke'),
    ).toHaveLength(2)
    expect(
      unclassified.calls.filter((call) => call.op === 'fillText'),
    ).toHaveLength(0)
  })

  it('previews Double Top/Bottom anchors before and after classification', () => {
    const partial = createFake2DContext()
    drawDrawings(partial, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [],
      preview: {
        type: 'doubleTopBottomPattern',
        anchors: [
          { time: bars[0]!.time, price: 110 },
          { time: bars[2]!.time, price: 100 },
        ],
      },
    })
    expect(partial.calls.filter((call) => call.op === 'stroke')).toHaveLength(1)
    expect(partial.calls.filter((call) => call.op === 'fillText')).toHaveLength(
      0,
    )

    const anchors = [
      { time: bars[0]!.time, price: 110 },
      { time: bars[2]!.time, price: 100 },
      { time: bars[4]!.time, price: 108 },
    ] as const
    const complete = createFake2DContext()
    drawDrawings(complete, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [],
      preview: {
        type: 'doubleTopBottomPattern',
        anchors,
      },
    })
    expect(complete.calls.filter((call) => call.op === 'stroke')).toHaveLength(
      3,
    )
    expect(
      complete.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['Double Top'])
  })

  it('extends lines to both plot edges for either slope and vertical anchors', () => {
    const verifyProjection = (
      firstAnchor: DrawingAnchor,
      secondAnchor: DrawingAnchor,
    ) => {
      const first = drawingAnchorToPoint(
        firstAnchor,
        bars,
        viewport,
        geometry,
        scale,
      )!
      const second = drawingAnchorToPoint(
        secondAnchor,
        bars,
        viewport,
        geometry,
        scale,
      )!
      const ctx = createFake2DContext()
      drawDrawings(ctx, {
        bars,
        viewport,
        geometry,
        scale,
        theme: lightTheme,
        objects: [
          object('extended', 'extendedLine', [firstAnchor, secondAnchor]),
        ],
      })
      const left = geometry.plotX
      const right = geometry.plotX + geometry.plotWidth
      if (Math.abs(second.x - first.x) < 1e-6) {
        expect(ctx.calls).toContainEqual(
          expect.objectContaining({ op: 'moveTo', args: [first.x, 0] }),
        )
        expect(ctx.calls).toContainEqual(
          expect.objectContaining({
            op: 'lineTo',
            args: [first.x, geometry.plotHeight],
          }),
        )
        return
      }
      const slope = (second.y - first.y) / (second.x - first.x)
      const leftY = first.y + (left - first.x) * slope
      const rightY = first.y + (right - first.x) * slope
      expect(ctx.calls).toContainEqual(
        expect.objectContaining({ op: 'moveTo', args: [left, leftY] }),
      )
      expect(ctx.calls).toContainEqual(
        expect.objectContaining({ op: 'lineTo', args: [right, rightY] }),
      )
    }

    verifyProjection(
      { time: bars[1]!.time, price: 100 },
      { time: bars[3]!.time, price: 110 },
    )
    verifyProjection(
      { time: bars[1]!.time, price: 110 },
      { time: bars[3]!.time, price: 100 },
    )
    verifyProjection(
      { time: bars[2]!.time, price: 100 },
      { time: bars[2]!.time, price: 110 },
    )
  })

  it('clips to the price pane, skips hidden objects, and paints selected handles', () => {
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [
        object(
          'hidden',
          'trendLine',
          [
            { time: 0, price: 100 },
            { time: 60_000, price: 101 },
          ],
          { hidden: true },
        ),
        object('selected', 'trendLine', [
          { time: 0, price: 100 },
          { time: 60_000, price: 101 },
        ]),
      ],
      selectedId: 'selected',
    })
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(3)
    expect(ctx.calls.filter((call) => call.op === 'rect')).toHaveLength(3)
    expect(
      ctx.calls
        .filter((call) => call.op === 'stroke')
        .every(
          (call) =>
            call.style.strokeStyle === '#ff0000' ||
            call.style.strokeStyle === lightTheme.crosshairColor,
        ),
    ).toBe(true)
  })

  it('extends rays to the visible right edge and uses a dashed preview', () => {
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [
        object('ray', 'ray', [
          { time: 60_000, price: 100 },
          { time: 120_000, price: 110 },
        ]),
      ],
      preview: {
        type: 'trendLine',
        anchors: [
          { time: 120_000, price: 105 },
          { time: 180_000, price: 115 },
        ],
        snapped: true,
      },
    })
    const rayEnd = ctx.calls.filter((call) => call.op === 'lineTo')[0]
    expect(rayEnd?.args[0]).toBe(geometry.plotWidth)
    expect(
      ctx.calls.some(
        (call) =>
          call.op === 'setLineDash' && JSON.stringify(call.args[0]) === '[5,3]',
      ),
    ).toBe(true)
    expect(
      ctx.calls.some((call) => call.op === 'arc' && call.args[2] === 4),
    ).toBe(true)
  })

  it('honors hide-all and does not draw indicator-pane geometry', () => {
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry: computeGeometry(800, 600, 'left', 1),
      scale,
      theme: lightTheme,
      objects: [
        object('trend', 'trendLine', [
          { time: 0, price: 100 },
          { time: 240_000, price: 110 },
        ]),
      ],
      hideAll: true,
    })
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(0)
  })

  it('uses the active log transform and clips exactly to the price pane', () => {
    const logGeometry = computeGeometry(800, 600, 'left', 1)
    const logScale = createPriceScale(
      { min: 90, max: 120 },
      100,
      logGeometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, side: 'left', mode: 'log' },
    )!
    const regularScale = createPriceScale(
      { min: 90, max: 120 },
      100,
      logGeometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, side: 'left' },
    )!
    const drawing = object('line', 'trendLine', [
      { time: 60_000, price: 100 },
      { time: 180_000, price: 110 },
    ])
    const regular = createFake2DContext()
    const logarithmic = createFake2DContext()
    drawDrawings(regular, {
      bars,
      viewport,
      geometry: logGeometry,
      scale: regularScale,
      theme: lightTheme,
      objects: [drawing],
    })
    drawDrawings(logarithmic, {
      bars,
      viewport,
      geometry: logGeometry,
      scale: logScale,
      theme: lightTheme,
      objects: [drawing],
    })
    expect(regular.calls.find((call) => call.op === 'rect')?.args).toEqual([
      logGeometry.plotX,
      0,
      logGeometry.plotWidth,
      logGeometry.plotHeight,
    ])
    const regularY = regular.calls.find((call) => call.op === 'moveTo')?.args[1]
    const logY = logarithmic.calls.find((call) => call.op === 'moveTo')?.args[1]
    expect(logY).not.toBe(regularY)
  })

  it('uses theme colors for selected handles while retaining the drawing color', () => {
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [
        object('selected', 'horizontalLine', [{ time: 0, price: 105 }]),
      ],
      selectedId: 'selected',
    })
    expect(
      ctx.calls.some(
        (call) => call.op === 'stroke' && call.style.strokeStyle === '#ff0000',
      ),
    ).toBe(true)
    expect(
      ctx.calls.some(
        (call) =>
          call.op === 'fill' && call.style.fillStyle === lightTheme.background,
      ),
    ).toBe(true)
  })

  it('renders only visible Fib levels between the two anchor times', () => {
    const ctx = createFake2DContext()
    const anchors = [
      { time: 60_000, price: 110 },
      { time: 180_000, price: 100 },
    ] as const
    const fib = object('fib', 'fibonacciRetracement', anchors, {
      fibLevels: [
        { coefficient: 0, visible: true, label: 'Base', color: '#008800' },
        { coefficient: 0.5, visible: true, label: '', color: null },
        { coefficient: 1, visible: false, label: 'Hidden', color: '#0000ff' },
      ],
    })
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [fib],
    })

    const strokes = ctx.calls.filter((call) => call.op === 'stroke')
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    expect(strokes).toHaveLength(2)
    expect(strokes.map((call) => call.style.strokeStyle)).toEqual([
      '#008800',
      '#ff0000',
    ])
    expect(labels).toEqual(['Base 0.00% 100.00', '50.00% 105.00'])
    expect(ctx.calls.some((call) => call.op === 'clip')).toBe(true)

    const firstPoint = drawingAnchorToPoint(
      anchors[0],
      bars,
      viewport,
      geometry,
      scale,
    )!
    const secondPoint = drawingAnchorToPoint(
      anchors[1],
      bars,
      viewport,
      geometry,
      scale,
    )!
    const midpointPrice = calculateFibonacciLevelPrice(
      110,
      100,
      0.5,
      'regular',
    )!
    const midpointY = scale.toY(midpointPrice)
    const midpointMove = ctx.calls.find(
      (call) => call.op === 'moveTo' && call.args[1] === midpointY,
    )
    const midpointLine = ctx.calls.find(
      (call) => call.op === 'lineTo' && call.args[1] === midpointY,
    )
    expect(midpointMove?.args[0]).toBeCloseTo(
      Math.min(firstPoint.x, secondPoint.x),
    )
    expect(midpointLine?.args[0]).toBeCloseTo(
      Math.max(firstPoint.x, secondPoint.x),
    )
  })

  it('renders Fibonacci Extension targets from its third anchor to the plot edge', () => {
    const ctx = createFake2DContext()
    const anchors = [
      { time: 60_000, price: 100 },
      { time: 120_000, price: 120 },
      { time: 180_000, price: 110 },
    ] as const
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('extension', 'fibonacciExtension', anchors)],
    })

    const strokes = ctx.calls.filter((call) => call.op === 'stroke')
    const labels = ctx.calls
      .filter((call) => call.op === 'fillText')
      .map((call) => call.args[0])
    expect(strokes).toHaveLength(5)
    expect(labels).toEqual([
      '0.00% 110.00',
      '61.80% 122.36',
      '100.00% 130.00',
      '161.80% 142.36',
      '261.80% 162.36',
    ])
    const pullbackPoint = drawingAnchorToPoint(
      anchors[2],
      bars,
      viewport,
      geometry,
      scale,
    )!
    const firstTargetY = scale.toY(110)
    const firstMove = ctx.calls.find(
      (call) => call.op === 'moveTo' && call.args[1] === firstTargetY,
    )
    const firstLine = ctx.calls.find(
      (call) => call.op === 'lineTo' && call.args[1] === firstTargetY,
    )
    expect(firstMove?.args[0]).toBeCloseTo(pullbackPoint.x)
    expect(firstLine?.args[0]).toBeCloseTo(geometry.plotX + geometry.plotWidth)

    const logScale = createPriceScale(
      { min: 20, max: 180 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )!
    const logContext = createFake2DContext()
    drawDrawings(logContext, {
      bars,
      viewport,
      geometry,
      scale: logScale,
      theme: lightTheme,
      objects: [object('extension-log', 'fibonacciExtension', anchors)],
    })
    expect(
      logContext.calls.filter((call) => call.op === 'fillText'),
    ).toHaveLength(5)
  })

  it('renders Fibonacci Fan rays with ratio and price labels', () => {
    const ctx = createFake2DContext()
    const anchors = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[4]!.time, price: 120 },
    ] as const
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('fan', 'fibonacciFan', anchors)],
    })
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(3)
    expect(
      ctx.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['38.20% 107.64', '50.00% 110.00', '61.80% 112.36'])
    const origin = drawingAnchorToPoint(
      anchors[0],
      bars,
      viewport,
      geometry,
      scale,
    )!
    const firstRay = fibonacciFanPathsFor(
      anchors,
      bars,
      viewport,
      geometry,
      scale,
    )[0]!.segment
    const firstMove = ctx.calls.find(
      (call) => call.op === 'moveTo' && call.args[1] === origin.y,
    )
    expect(firstMove?.args[0]).toBeCloseTo(origin.x)
    expect(firstRay[1].x).toBe(geometry.plotX + geometry.plotWidth)
  })

  it('renders Fibonacci Time Zones by bar slot and clips future guides', () => {
    const anchors = [
      { time: bars[1]!.time, price: 100 },
      { time: bars[2]!.time, price: 110 },
    ] as const
    const visible = createFake2DContext()
    drawDrawings(visible, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('zones', 'fibonacciTimeZones', anchors)],
    })
    expect(visible.calls.filter((call) => call.op === 'stroke')).toHaveLength(4)
    expect(
      visible.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['0', '1', '2', '3'])

    const future = createFake2DContext()
    drawDrawings(future, {
      bars,
      viewport: { ...viewport, rightOffset: 3 },
      geometry,
      scale,
      theme: lightTheme,
      objects: [object('zones-future', 'fibonacciTimeZones', anchors)],
    })
    expect(future.calls.filter((call) => call.op === 'stroke')).toHaveLength(5)
    expect(
      future.calls
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args[0]),
    ).toEqual(['0', '1', '2', '3', '5'])
  })

  it('uses the default Fib levels in previews and log-price geometry', () => {
    const previewContext = createFake2DContext()
    drawDrawings(previewContext, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [],
      preview: {
        type: 'fibonacciRetracement',
        anchors: [
          { time: 60_000, price: 110 },
          { time: 180_000, price: 100 },
        ],
      },
    })
    expect(
      previewContext.calls.filter((call) => call.op === 'stroke'),
    ).toHaveLength(7)
    expect(
      previewContext.calls.some(
        (call) =>
          call.op === 'setLineDash' && JSON.stringify(call.args[0]) === '[5,3]',
      ),
    ).toBe(true)

    const logScale = createPriceScale(
      { min: 20, max: 120 },
      100,
      geometry.plotHeight,
      { ...DEFAULT_PRICE_SCALE, mode: 'log' },
    )!
    const logContext = createFake2DContext()
    drawDrawings(logContext, {
      bars,
      viewport,
      geometry,
      scale: logScale,
      theme: lightTheme,
      objects: [
        object(
          'fib-log',
          'fibonacciRetracement',
          [
            { time: 60_000, price: 100 },
            { time: 180_000, price: 25 },
          ],
          {
            fibLevels: [
              { coefficient: 0.5, visible: true, label: '', color: null },
            ],
          },
        ),
      ],
    })
    const midpoint = logContext.calls.find(
      (call) => call.op === 'fillText' && call.args[0] === '50.00% 50.00',
    )
    expect(midpoint).toBeDefined()
    expect(
      logContext.calls.filter((call) => call.op === 'stroke'),
    ).toHaveLength(1)
  })

  it('renders a fixed-range volume profile from inclusive raw bars', () => {
    const ctx = createFake2DContext()
    drawDrawings(ctx, {
      bars,
      sourceBars: bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: [
        object('fixed-vp', 'fixedRangeVolumeProfile', [
          { time: bars[1]!.time, price: 100 },
          { time: bars[3]!.time, price: 104 },
        ]),
      ],
    })
    expect(
      ctx.calls.some(
        (call) =>
          call.op === 'fillRect' &&
          call.style.fillStyle === lightTheme.volumeUpColor,
      ),
    ).toBe(true)
    expect(ctx.calls.some((call) => call.op === 'strokeRect')).toBe(true)
    expect(
      ctx.calls.some(
        (call) => call.op === 'stroke' && String(call.style.lineDash) === '3,3',
      ),
    ).toBe(true)
  })
})
