import { describe, expect, it } from 'vitest'
import { lightTheme } from '../theme.js'
import { formatMeasurementLabel, measureRange } from '../measurement.js'
import { createFake2DContext } from '../../../test/fake2d.js'
import { computeGeometry } from '../renderer.js'
import { createPriceScale, DEFAULT_PRICE_SCALE } from '../scale.js'
import { drawingAnchorToPoint } from './coordinates.js'
import { calculateFibonacciLevelPrice } from './fibonacci.js'
import type { DrawingObject } from './types.js'
import { layoutTextAnnotation } from './textAnnotation.js'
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

  it('renders trend, horizontal, ray, and rectangle primitives', () => {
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
    ]
    drawDrawings(ctx, {
      bars,
      viewport,
      geometry,
      scale,
      theme: lightTheme,
      objects: drawings,
    })
    expect(ctx.calls.filter((call) => call.op === 'stroke')).toHaveLength(4)
    expect(ctx.calls.filter((call) => call.op === 'rect')).toHaveLength(2)
    expect(ctx.calls.filter((call) => call.op === 'lineTo').length).toBe(3)
    expect(ctx.calls.some((call) => call.op === 'clip')).toBe(true)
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
})
