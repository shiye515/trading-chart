import { describe, expect, it } from 'vitest'
import { createFake2DContext, type Fake2DContext } from '../../test/fake2d.js'
import type { Bar } from './model.js'
import {
  computeGeometry,
  createViewportBounds,
  drawIndicatorPlots,
  formatPrice,
  getPriceScaleInfo,
  prepareScene,
  renderMain,
  renderOverlay,
  type MainRenderInput,
} from './renderer.js'
import { CHART_LAYOUT as L } from './defaults.js'
import { fitViewport } from './model.js'
import { darkTheme, lightTheme } from './theme.js'
import { DEFAULT_PRICE_SCALE, priceToY } from './scale.js'
import { barCentreX } from './scale.js'
import {
  CHART_STYLES,
  heikinAshi,
  kagiPath,
  lineBreak,
  pointAndFigureSeries,
  rangeBars,
  renko,
  type ChartStyle,
  type PointAndFigureSeries,
} from './seriesStyles.js'
import {
  ICHIMOKU_CLOUD,
  VOLUME_PROFILE_VISIBLE_RANGE,
} from './indicators/builtins.js'
import type { IndicatorResult } from './indicators/calculate.js'
import type { ComparisonSeries } from './comparison.js'
import type { DrawingObject } from './drawings/types.js'

// Colour expectations read from the theme under test.
const D = lightTheme

const HOUR = 3_600_000

const bars: Bar[] = [
  {
    time: Date.UTC(2026, 0, 2, 10),
    open: 100,
    high: 112,
    low: 98,
    close: 110,
    volume: 300,
  },
  {
    time: Date.UTC(2026, 0, 2, 11),
    open: 110,
    high: 113,
    low: 104,
    close: 105,
    volume: 500,
  },
  {
    time: Date.UTC(2026, 0, 2, 12),
    open: 105,
    high: 109,
    low: 103,
    close: 108,
    volume: 200,
  },
]

const geometry = computeGeometry(800, 600)
const viewport = fitViewport(
  bars.length,
  createViewportBounds(geometry.plotWidth),
)
const input: MainRenderInput = { bars, viewport, geometry, theme: lightTheme }

const overlayResult = (
  values: readonly (number | null)[],
  type: 'line' | 'histogram' = 'line',
): IndicatorResult => ({
  config: { instanceId: 'overlay-1', definitionId: 'custom', inputs: {} },
  definition: {
    id: 'custom',
    name: 'Custom',
    shortName: 'Custom',
    pane: 'overlay',
    inputs: [],
    plots: [{ id: 'value', name: 'Value', type, color: '#cc00cc' }],
    calculate: () => [],
  },
  points: bars.map((bar, index) => ({
    time: bar.time,
    values: { value: values[index] ?? null },
  })),
})

const comparisonSeries = (
  symbol: string,
  color: string,
  closes: readonly number[],
  primaryIndexes: readonly number[] = closes.map((_, index) => index),
): ComparisonSeries => ({
  symbol,
  title: symbol,
  color,
  bars: closes.map((close, index) => {
    const primary = bars[primaryIndexes[index]!]!
    return {
      ...primary,
      open: close,
      high: close,
      low: close,
      close,
      volume: 0,
    }
  }),
})

const opsOf = (ctx: Fake2DContext, op: string) =>
  ctx.calls.filter((call) => call.op === op)

describe('computeGeometry', () => {
  it('reserves the axis strips', () => {
    expect(geometry.plotWidth).toBe(800 - L.priceAxisWidth)
    expect(geometry.plotHeight).toBe(600 - L.timeAxisHeight)
  })
})

describe('formatPrice', () => {
  it('uses two decimals for coarse steps and more for fine ones', () => {
    expect(formatPrice(108, 2)).toBe('108.00')
    expect(formatPrice(0.25, 0.25)).toBe('0.25')
  })

  it('uses configured precision and falls back for invalid overrides', () => {
    expect(formatPrice(1.23456, 0.01, 0)).toBe('1')
    expect(formatPrice(1.23456, 0.01, 3)).toBe('1.235')
    expect(formatPrice(1.23456, 0.01, 11)).toBe('1.235')
    expect(formatPrice(1.23456, 0.01, 2.5)).toBe('1.235')
    expect(formatPrice(1.23456, 0.01)).toBe('1.235')
  })
})

describe('renderMain', () => {
  const ctx = createFake2DContext()

  it('draws Kagi steps with swing weights and scales to Kagi prices', () => {
    const kagiPath = [
      {
        time: bars[0]!.time,
        sourceIndex: 0,
        price: 100,
        direction: 0 as const,
        weight: 'thin' as const,
      },
      {
        time: bars[1]!.time,
        sourceIndex: 1,
        price: 110,
        direction: 1 as const,
        weight: 'thin' as const,
      },
      {
        time: bars[2]!.time,
        sourceIndex: 2,
        price: 105,
        direction: -1 as const,
        weight: 'thick' as const,
      },
    ]
    const input: MainRenderInput = {
      bars,
      viewport,
      geometry,
      theme: lightTheme,
      chartStyle: 'kagi',
      kagiPath,
      showVolumeOverlay: true,
      showLastPriceLine: false,
    }
    const canvas = createFake2DContext()
    renderMain(canvas, input)
    const kagiStrokes = opsOf(canvas, 'stroke').filter((call) =>
      [D.upColor, D.downColor].includes(String(call.style.strokeStyle)),
    )
    expect(kagiStrokes.map((call) => call.style.strokeStyle)).toEqual([
      D.upColor,
      D.downColor,
    ])
    expect(kagiStrokes.map((call) => call.style.lineWidth)).toEqual([1.25, 2.5])
    const scene = prepareScene(input)
    expect(scene?.scale.range.min).toBeGreaterThan(98)
    expect(scene?.scale.range.max).toBeLessThan(113)
    expect(opsOf(canvas, 'fillRect').length).toBeGreaterThan(0)
  })

  it('renders Point & Figure X/O marks in equally spaced column slots', () => {
    const pointAndFigure: PointAndFigureSeries = {
      anchor: 100,
      boxSize: 1,
      columns: [
        {
          direction: 'X',
          startLevel: 1,
          endLevel: 3,
          sourceTime: bars[1]!.time,
          volume: 6,
        },
        {
          direction: 'O',
          startLevel: 2,
          endLevel: -1,
          sourceTime: bars[2]!.time,
          volume: 4,
        },
      ],
      bars: [
        {
          time: bars[1]!.time,
          open: 101,
          high: 103,
          low: 101,
          close: 103,
          volume: 6,
        },
        {
          time: bars[2]!.time,
          open: 102,
          high: 102,
          low: 99,
          close: 99,
          volume: 4,
        },
      ],
    }
    const input: MainRenderInput = {
      bars: pointAndFigure.bars,
      viewport: fitViewport(
        pointAndFigure.bars.length,
        createViewportBounds(geometry.plotWidth),
      ),
      geometry,
      theme: lightTheme,
      chartStyle: 'pointAndFigure',
      pointAndFigure,
      showVolumeOverlay: true,
      showLastPriceLine: false,
    }
    const canvas = createFake2DContext()
    renderMain(canvas, input)
    const xStrokes = opsOf(canvas, 'stroke').filter(
      (call) => call.style.strokeStyle === D.upColor,
    )
    const circles = opsOf(canvas, 'arc').filter(
      (call) => call.style.strokeStyle === D.downColor,
    )
    const xMoves = opsOf(canvas, 'moveTo').filter(
      (call) => call.style.strokeStyle === D.upColor,
    )
    const scene = prepareScene(input)
    expect(xStrokes).toHaveLength(3)
    expect(circles).toHaveLength(4)
    expect(new Set(circles.map((call) => call.args[0])).size).toBe(1)
    expect(circles[0]?.args[0]).toBeCloseTo(scene!.x(1))
    const halfWidth = Math.min(
      6,
      Math.max(2, scene!.viewport.barSpacing * 0.32),
    )
    expect(xMoves[0]?.args[0]).toBeCloseTo(scene!.x(0) - halfWidth)
  })

  it('displaces Ichimoku lines and fills bullish and bearish cloud segments', () => {
    const ichimoku: IndicatorResult = {
      config: {
        instanceId: 'ichimoku-test',
        definitionId: ICHIMOKU_CLOUD.id,
        inputs: {
          conversionLength: 2,
          baseLength: 2,
          spanBLength: 2,
          displacement: 1,
        },
      },
      definition: ICHIMOKU_CLOUD,
      points: bars.map((bar, index) => ({
        time: bar.time,
        values: {
          tenkan: 10 + index,
          kijun: 9 + index,
          spanA: [5, 7, 6][index]!,
          spanB: [4, 6, 8][index]!,
          chikou: 100 + index,
        },
      })),
    }
    const ichimokuViewport = { barSpacing: 50, rightOffset: 2.5 }
    const ichimokuInput = {
      ...input,
      viewport: ichimokuViewport,
      indicators: [ichimoku],
    }
    const scene = prepareScene(ichimokuInput)
    if (!scene) throw new Error('expected an Ichimoku render scene')
    const canvas = createFake2DContext()
    drawIndicatorPlots(canvas, scene, [ichimoku])
    const startX = (index: number) =>
      geometry.plotX +
      barCentreX(index, bars.length - 1, ichimokuViewport, geometry.plotWidth)
    const firstMove = (color: string) =>
      canvas.calls.find(
        (call) => call.op === 'moveTo' && call.style.strokeStyle === color,
      )
    expect(firstMove('#2962ff')?.args[0]).toBeCloseTo(startX(0))
    expect(firstMove('#089981')?.args[0]).toBeCloseTo(startX(1))
    expect(firstMove('#8e24aa')?.args[0]).toBeCloseTo(startX(0))
    expect(
      canvas.calls.some(
        (call) =>
          call.op === 'fill' && call.style.fillStyle === lightTheme.upFillColor,
      ),
    ).toBe(true)
    expect(
      canvas.calls.some(
        (call) =>
          call.op === 'fill' &&
          call.style.fillStyle === lightTheme.downFillColor,
      ),
    ).toBe(true)
    expect(
      canvas.calls.some(
        (call) =>
          call.op === 'rect' &&
          call.args[0] === geometry.plotX &&
          call.args[2] === geometry.plotWidth,
      ),
    ).toBe(true)
  })

  it('draws active raw-price alert lines through the current price scale only', () => {
    const priceAlerts = [
      {
        id: 'active-up',
        price: 105,
        direction: 'up' as const,
        status: 'active' as const,
        previousClose: 100,
      },
      {
        id: 'triggered-down',
        price: 110,
        direction: 'down' as const,
        status: 'triggered' as const,
        previousClose: 111,
        triggeredAt: 1,
      },
    ]
    const alertInput = {
      ...input,
      priceScale: { ...DEFAULT_PRICE_SCALE, mode: 'percent' as const },
      priceAlerts,
    }
    const scene = prepareScene(alertInput)
    if (!scene) throw new Error('expected an alert render scene')
    const canvas = createFake2DContext()
    renderMain(canvas, alertInput)
    const alertMove = canvas.calls.find(
      (call) =>
        call.op === 'moveTo' &&
        call.style.strokeStyle === lightTheme.upColor &&
        String(call.style.lineDash) === '6,4',
    )
    expect(alertMove?.args[1]).toBeCloseTo(Math.round(scene.y(105)) + 0.5)
    expect(
      canvas.calls.some(
        (call) =>
          call.op === 'moveTo' &&
          call.style.strokeStyle === lightTheme.downColor &&
          String(call.style.lineDash) === '6,4',
      ),
    ).toBe(false)
  })

  it('renders Volume Profile rows and POC/value-area boundaries without changing price scale', () => {
    const profile: IndicatorResult = {
      config: {
        instanceId: 'vpvr-test',
        definitionId: VOLUME_PROFILE_VISIBLE_RANGE.id,
        inputs: { rows: 4, valueAreaPercent: 70 },
      },
      definition: VOLUME_PROFILE_VISIBLE_RANGE,
      points: bars.map((bar) => ({
        time: bar.time,
        values: { profile: null },
      })),
    }
    const profileInput = {
      ...input,
      sourceBars: bars,
      indicators: [profile],
    }
    const baseScene = prepareScene(input)
    const profileScene = prepareScene(profileInput)
    expect(profileScene?.scale.range).toEqual(baseScene?.scale.range)
    const canvas = createFake2DContext()
    renderMain(canvas, profileInput)
    expect(
      canvas.calls.some(
        (call) =>
          call.op === 'fillRect' &&
          call.style.fillStyle === lightTheme.volumeUpColor,
      ),
    ).toBe(true)
    expect(
      canvas.calls.some(
        (call) =>
          call.op === 'fillRect' &&
          call.style.fillStyle === lightTheme.volumeDownColor,
      ),
    ).toBe(true)
    expect(canvas.calls.some((call) => call.op === 'strokeRect')).toBe(true)
    expect(
      canvas.calls.some(
        (call) => call.op === 'stroke' && String(call.style.lineDash) === '3,3',
      ),
    ).toBe(true)
    expect(
      canvas.calls.some(
        (call) =>
          call.op === 'rect' &&
          call.args[0] === geometry.plotX &&
          call.args[2] === geometry.plotWidth,
      ),
    ).toBe(true)
  })

  it('recalculates rendered profile rows for the current visible time range', () => {
    const sourceBars: Bar[] = Array.from({ length: 200 }, (_, index) => {
      const broad = index >= 100
      const centre = broad ? 150 : 100
      return {
        time: index * HOUR,
        open: centre,
        high: broad ? 200 : centre,
        low: broad ? 100 : centre,
        close: centre,
        volume: 10,
      }
    })
    const profile: IndicatorResult = {
      config: {
        instanceId: 'vpvr-range-test',
        definitionId: VOLUME_PROFILE_VISIBLE_RANGE.id,
        inputs: { rows: 24, valueAreaPercent: 70 },
      },
      definition: VOLUME_PROFILE_VISIBLE_RANGE,
      points: sourceBars.map((bar) => ({
        time: bar.time,
        values: { profile: null },
      })),
    }
    const renderProfile = (rightOffset: number) => {
      const canvas = createFake2DContext()
      const profileInput = {
        ...input,
        bars: sourceBars,
        sourceBars,
        viewport: { barSpacing: 8, rightOffset },
        indicators: [profile],
      }
      renderMain(canvas, profileInput)
      return canvas.calls.filter(
        (call) =>
          call.op === 'fillRect' &&
          (call.style.fillStyle === lightTheme.volumeUpColor ||
            call.style.fillStyle === lightTheme.volumeDownColor) &&
          Number(call.args[0]) >= geometry.plotX + geometry.plotWidth * 0.7 &&
          Number(call.args[1]) < geometry.plotHeight * 0.75 &&
          Number(call.args[3]) < 30,
      )
    }
    expect(renderProfile(0).length).toBeGreaterThan(10)
    expect(renderProfile(-110)).toHaveLength(1)
  })

  it('draws a configured watermark inside the plot in both themes', () => {
    for (const theme of [lightTheme, darkTheme]) {
      const watermarkContext = createFake2DContext()
      renderMain(watermarkContext, {
        ...input,
        theme,
        watermark: 'Sample chart',
      })
      const watermark = watermarkContext.calls.find(
        (call) => call.op === 'fillText' && call.args[0] === 'Sample chart',
      )
      expect(watermark).toBeDefined()
      expect(watermark?.args[1]).toBeCloseTo(
        geometry.plotX + geometry.plotWidth / 2,
      )
      expect(watermark?.args[2]).toBeCloseTo(geometry.plotHeight / 2)
      expect(watermark?.style.globalAlpha).toBeLessThan(1)
    }
  })

  it('does not draw a watermark when none is supplied', () => {
    const plainContext = createFake2DContext()
    renderMain(plainContext, input)
    expect(
      plainContext.calls.some(
        (call) => call.op === 'fillText' && call.args[0] === 'Sample chart',
      ),
    ).toBe(false)
  })

  it('paints the background first', () => {
    renderMain(ctx, input)
    expect(ctx.calls[0]).toMatchObject({
      op: 'fillRect',
      args: [0, 0, 800, 600],
    })
    expect(ctx.calls[0].style.fillStyle).toBe(D.background)
  })

  it('draws rising and falling candles with their own colours', () => {
    const fills = opsOf(ctx, 'fillRect')
    expect(fills.some((c) => c.style.fillStyle === D.upColor)).toBe(true)
    expect(fills.some((c) => c.style.fillStyle === D.downColor)).toBe(true)
  })

  it('overlays semi-transparent volume bars', () => {
    const fills = opsOf(ctx, 'fillRect')
    expect(fills.some((c) => c.style.fillStyle === D.volumeUpColor)).toBe(true)
    expect(fills.some((c) => c.style.fillStyle === D.volumeDownColor)).toBe(
      true,
    )
  })

  it('hides only the main price-pane volume overlay when disabled', () => {
    const hidden = createFake2DContext()
    renderMain(hidden, { ...input, showVolumeOverlay: false })
    expect(
      opsOf(hidden, 'fillRect').some(
        (call) =>
          call.style.fillStyle === D.volumeUpColor ||
          call.style.fillStyle === D.volumeDownColor,
      ),
    ).toBe(false)
    expect(
      opsOf(hidden, 'fillRect').some(
        (call) => call.style.fillStyle === D.upColor,
      ),
    ).toBe(true)
  })

  it('hides horizontal and vertical grid lines independently while keeping axes and bars', () => {
    const gridLineCount = (
      options: Pick<MainRenderInput, 'showHorizontalGrid' | 'showVerticalGrid'>,
    ) => {
      const target = createFake2DContext()
      renderMain(target, { ...input, ...options })
      return target.calls.filter(
        (call) =>
          call.op === 'lineTo' && call.style.strokeStyle === D.gridColor,
      ).length
    }
    const both = gridLineCount({})
    const verticalOnly = gridLineCount({ showHorizontalGrid: false })
    const horizontalOnly = gridLineCount({ showVerticalGrid: false })
    const none = gridLineCount({
      showHorizontalGrid: false,
      showVerticalGrid: false,
    })
    expect(both).toBeGreaterThan(verticalOnly)
    expect(both).toBeGreaterThan(horizontalOnly)
    expect(verticalOnly).toBeGreaterThan(0)
    expect(horizontalOnly).toBeGreaterThan(0)
    expect(none).toBe(0)
  })

  it('paints every volume bar beneath the candles', () => {
    const ctx2 = createFake2DContext()
    renderMain(ctx2, input)
    const styles = ctx2.calls.map((call) => call.style.fillStyle)
    const firstCandle = styles.indexOf(D.upColor)
    const lastVolume = styles.lastIndexOf(D.volumeUpColor)
    expect(firstCandle).toBeGreaterThan(-1)
    expect(lastVolume).toBeGreaterThan(-1)
    expect(lastVolume).toBeLessThan(firstCandle)
  })

  it('draws the last close line and a coloured tag with white text', () => {
    const texts = opsOf(ctx, 'fillText')
    expect(texts.some((c) => c.args[0] === '108.00')).toBe(true)
    const tags = fillsAtRightAxis(opsOf(ctx, 'fillRect'))
    expect(tags.some((c) => c.style.fillStyle === D.upColor)).toBe(true)
  })

  it('uses symbol tick precision for raw prices but keeps relative axes on scale-step precision', () => {
    const raw = createFake2DContext()
    renderMain(raw, { ...input, symbolPricePrecision: 4 })
    expect(
      opsOf(raw, 'fillText').some((call) => call.args[0] === '108.0000'),
    ).toBe(true)
    const logarithmic = createFake2DContext()
    renderMain(logarithmic, {
      ...input,
      priceScale: { ...DEFAULT_PRICE_SCALE, mode: 'log' },
      symbolPricePrecision: 4,
    })
    expect(
      opsOf(logarithmic, 'fillText').some(
        (call) => call.args[0] === '108.0000',
      ),
    ).toBe(true)
    const explicit = createFake2DContext()
    renderMain(explicit, {
      ...input,
      pricePrecision: 2,
      symbolPricePrecision: 4,
    })
    expect(
      opsOf(explicit, 'fillText').some((call) => call.args[0] === '108.00'),
    ).toBe(true)
    expect(
      opsOf(explicit, 'fillText').some((call) => call.args[0] === '108.0000'),
    ).toBe(false)
    const relativeInput = {
      ...input,
      priceScale: { ...DEFAULT_PRICE_SCALE, mode: 'percent' as const },
      symbolPricePrecision: 4,
    }
    const relativeScene = prepareScene(relativeInput)!
    const expectedRelative =
      formatPrice(
        relativeScene.scale.labelValue(bars.at(-1)!.close),
        relativeScene.step,
      ) + '%'
    const relative = createFake2DContext()
    renderMain(relative, relativeInput)
    expect(
      opsOf(relative, 'fillText').some(
        (call) => call.args[0] === expectedRelative,
      ),
    ).toBe(true)
    const indexedInput = {
      ...input,
      priceScale: { ...DEFAULT_PRICE_SCALE, mode: 'indexed100' as const },
      symbolPricePrecision: 4,
    }
    const indexedScene = prepareScene(indexedInput)!
    const expectedIndexed = formatPrice(
      indexedScene.scale.labelValue(bars.at(-1)!.close),
      indexedScene.step,
    )
    const indexed = createFake2DContext()
    renderMain(indexed, indexedInput)
    expect(
      opsOf(indexed, 'fillText').some(
        (call) => call.args[0] === expectedIndexed,
      ),
    ).toBe(true)
  })

  it('hides the last-price guide and axis tag without hiding bars or other axis ticks', () => {
    const hidden = createFake2DContext()
    renderMain(hidden, { ...input, showLastPriceLine: false })
    expect(
      opsOf(hidden, 'fillText').some((call) => call.args[0] === '108.00'),
    ).toBe(false)
    expect(
      opsOf(hidden, 'fillRect').some(
        (call) => call.style.fillStyle === D.upColor,
      ),
    ).toBe(true)
    expect(
      opsOf(hidden, 'fillText').some((call) => call.args[0] === '110.00'),
    ).toBe(true)
  })

  it('labels the price axis with majors in a bold font', () => {
    const texts = opsOf(ctx, 'fillText')
    expect(
      texts.some(
        (c) => c.args[0] === '110.00' && /bold/.test(String(c.style.font)),
      ),
    ).toBe(true)
    expect(
      texts.some(
        (c) => c.args[0] === '108.00' && !/bold/.test(String(c.style.font)),
      ),
    ).toBe(true)
  })

  it('keeps the latest close legible when it falls on an axis tick', () => {
    const ctx2 = createFake2DContext()
    renderMain(ctx2, input)
    expect(
      opsOf(ctx2, 'fillText').filter((call) => call.args[0] === '108.00'),
    ).toHaveLength(1)
  })

  it('labels the time axis', () => {
    const texts = opsOf(ctx, 'fillText')
    expect(texts.some((c) => c.args[0] === '10:00')).toBe(true)
    expect(texts.some((c) => c.args[0] === '12:00')).toBe(true)
  })

  it('keeps the entire time label inside the plot at both edges', () => {
    const canvas = createFake2DContext()
    renderMain(canvas, {
      ...input,
      viewport: { barSpacing: geometry.plotWidth / 2, rightOffset: 0 },
    })
    const labels = opsOf(canvas, 'fillText').filter(
      (call) => call.args[2] === geometry.plotHeight + 7,
    )
    expect(labels.length).toBeGreaterThanOrEqual(2)
    for (const { args } of labels) {
      const half = canvas.measureText(String(args[0])).width / 2
      expect(Number(args[1]) - half).toBeGreaterThanOrEqual(0)
      expect(Number(args[1]) + half).toBeLessThanOrEqual(geometry.plotWidth)
    }
  })

  it('only draws bars inside the visible range', () => {
    const many: Bar[] = Array.from({ length: 600 }, (_, i) => ({
      time: Date.UTC(2026, 0, 2, 10) + i * HOUR,
      open: 10,
      high: 11,
      low: 9,
      close: 10,
      volume: 1,
    }))
    const vp = { barSpacing: 2, rightOffset: 0 }
    const ctx2 = createFake2DContext()
    renderMain(ctx2, { bars: many, viewport: vp, geometry, theme: lightTheme })
    const fills = opsOf(ctx2, 'fillRect').filter(
      (c) => c.style.fillStyle === D.upColor,
    )
    // 600 candles × 2 fills (wick + body) plus background/grid/tag fills.
    expect(fills.length).toBeLessThanOrEqual(600 * 2)
    for (const fill of fills) {
      const x = fill.args[0] as number
      // The first visible candle may start half a pixel off-plot; the last
      // close tag lives on the price axis, inside the canvas.
      expect(x).toBeGreaterThanOrEqual(-2)
      expect(x).toBeLessThan(geometry.width)
    }
  })

  it('colours major axis labels with the text colour and minor ones with the muted colour', () => {
    const ctx2 = createFake2DContext()
    renderMain(ctx2, input)
    const labels = opsOf(ctx2, 'fillText')
    expect(
      labels.some(
        (c) =>
          /bold/.test(String(c.style.font)) &&
          c.style.fillStyle === lightTheme.axisMajorColor,
      ),
    ).toBe(true)
    expect(
      labels.some(
        (c) =>
          !/bold/.test(String(c.style.font)) &&
          c.style.fillStyle === lightTheme.axisMinorColor,
      ),
    ).toBe(true)
  })

  it('takes every colour from the dark theme when it is given', () => {
    const ctx2 = createFake2DContext()
    renderMain(ctx2, { ...input, theme: darkTheme })
    expect(ctx2.calls[0].style.fillStyle).toBe(darkTheme.background)
    const fills = opsOf(ctx2, 'fillRect').map((call) => call.style.fillStyle)
    expect(fills).toContain(darkTheme.upColor)
    expect(fills).toContain(darkTheme.downColor)
    expect(fills).toContain(darkTheme.volumeUpColor)
    expect(fills).toContain(darkTheme.volumeDownColor)
    // White is the dark theme's tag text colour, but never a filled area.
    expect(fills).not.toContain(lightTheme.background)
    const labels = opsOf(ctx2, 'fillText')
    expect(labels.map((call) => call.style.fillStyle)).toEqual(
      expect.arrayContaining(['#b8b8b8', '#727272']),
    )
  })

  it('draws nothing beyond the background for empty data', () => {
    const ctx2 = createFake2DContext()
    renderMain(ctx2, { bars: [], viewport, geometry, theme: lightTheme })
    expect(ctx2.calls).toHaveLength(1)
  })

  it.each(CHART_STYLES)(
    'draws overlay plots above $id price shapes',
    ({ id }) => {
      const ctx = createFake2DContext()
      renderMain(ctx, {
        ...input,
        chartStyle: id,
        indicators: [overlayResult([100, 101, 102])],
      })
      const overlayStroke = ctx.calls.findIndex(
        (call) => call.op === 'stroke' && call.style.strokeStyle === '#cc00cc',
      )
      const priceTag = ctx.calls.findIndex(
        (call) =>
          call.op === 'fillText' &&
          call.style.fillStyle === D.crosshairLabelTextColor,
      )
      expect(overlayStroke).toBeGreaterThan(-1)
      expect(overlayStroke).toBeLessThan(priceTag)
    },
  )

  it('includes finite overlay values in auto range and uses the supplied theme', () => {
    const indicators = [overlayResult([100, 130, 105])]
    expect(getPriceScaleInfo({ ...input, indicators }).range?.max).toBe(130)
    const ctx = createFake2DContext()
    renderMain(ctx, { ...input, theme: darkTheme, indicators })
    expect(
      opsOf(ctx, 'stroke').some((call) => call.style.strokeStyle === '#cc00cc'),
    ).toBe(true)
  })

  it('draws comparison percentages over the primary price series and autoscale', () => {
    const comparison = comparisonSeries('COMP', '#123456', [50, 55, 60])
    const priceScale = { ...DEFAULT_PRICE_SCALE, mode: 'percent' as const }
    const ctx = createFake2DContext()

    renderMain(ctx, { ...input, priceScale, comparisons: [comparison] })

    const comparePath = ctx.calls.filter(
      (call) =>
        ['moveTo', 'lineTo'].includes(call.op) &&
        call.style.strokeStyle === comparison.color,
    )
    expect(comparePath.map(({ op }) => op)).toEqual([
      'moveTo',
      'lineTo',
      'lineTo',
    ])
    expect(
      getPriceScaleInfo({ ...input, priceScale, comparisons: [comparison] })
        .range?.max,
    ).toBeCloseTo(132, 8)
    expect(opsOf(ctx, 'fillRect').length).toBeGreaterThan(0)
  })

  it('uses distinct comparison colors and starts a new path across missing buckets', () => {
    const first = comparisonSeries('FIRST', '#aa0000', [50, 55], [0, 2])
    const second = comparisonSeries('SECOND', '#00aa00', [80, 85, 90])
    const ctx = createFake2DContext()
    renderMain(ctx, {
      ...input,
      chartStyle: 'candles',
      priceScale: { ...DEFAULT_PRICE_SCALE, mode: 'percent' },
      comparisons: [first, second],
    })

    const pathOps = (color: string) =>
      ctx.calls
        .filter(
          (call) =>
            ['moveTo', 'lineTo'].includes(call.op) &&
            call.style.strokeStyle === color,
        )
        .map(({ op }) => op)
    expect(pathOps(first.color)).toEqual(['moveTo', 'moveTo'])
    expect(pathOps(second.color)).toEqual(['moveTo', 'lineTo', 'lineTo'])
    expect(opsOf(ctx, 'fillRect').length).toBeGreaterThan(0)
  })

  it('clips histogram overlays to the plot and treats nulls as gaps', () => {
    const ctx = createFake2DContext()
    renderMain(ctx, {
      ...input,
      indicators: [overlayResult([null, 130, 105], 'histogram')],
    })
    const clip = opsOf(ctx, 'clip').findIndex(
      (_, index, calls) => index >= 0 && calls.length > 0,
    )
    expect(clip).toBeGreaterThanOrEqual(0)
    const histogram = opsOf(ctx, 'fillRect').filter(
      (call) => call.style.fillStyle === '#cc00cc',
    )
    expect(histogram).toHaveLength(2)
    expect(
      histogram.every((call) => Number(call.args[0]) >= geometry.plotX),
    ).toBe(true)
  })
})

const sample = [
  { ...bars[0], open: 17, high: 21, low: 16, close: 20 },
  { ...bars[1], open: 15, high: 19, low: 14, close: 18 },
]
const spacing = 60
const width = spacing * L.bodyWidthRatio
const right = geometry.plotWidth - spacing
const left = right - spacing
const height = geometry.plotHeight
const priceY = (price: number, min = 14, max = 21) =>
  priceToY(price, { min, max }, height, L.topMarginRatio, L.bottomMarginRatio)

function pointAndFigureTestSeries(): PointAndFigureSeries {
  return pointAndFigureSeries(
    [sample[0]!, sample[1]!, { ...sample[0]!, time: sample[1]!.time + HOUR }],
    5,
    2,
  )
}

function rangeTestBars(): Bar[] {
  return rangeBars(
    [sample[0]!, sample[1]!, { ...sample[0]!, time: sample[1]!.time + HOUR }],
    10,
  )
}

function draw(
  chartStyle: ChartStyle,
  overrides: Partial<MainRenderInput> = {},
) {
  const ctx = createFake2DContext()
  const pointAndFigure =
    chartStyle === 'pointAndFigure' ? pointAndFigureTestSeries() : undefined
  const range = chartStyle === 'range' ? rangeTestBars() : undefined
  renderMain(ctx, {
    ...input,
    bars: pointAndFigure?.bars ?? range ?? sample,
    viewport: { barSpacing: spacing, rightOffset: 1 },
    chartStyle,
    kagiPath: chartStyle === 'kagi' ? kagiPath(sample) : undefined,
    pointAndFigure,
    ...overrides,
  })
  return ctx
}

describe('individual price shapes', () => {
  it('draws high-low stems with right closes and left opens only on OHLC bars', () => {
    for (const style of ['bars', 'hlcBars'] as const) {
      const fills = opsOf(draw(style), 'fillRect').filter(
        (c) =>
          c.style.fillStyle === D.upColor &&
          Number(c.args[0]) < geometry.plotWidth,
      )
      expect(fills.slice(style === 'bars' ? 3 : 2).map((c) => c.args)).toEqual([
        [right - 0.5, priceY(19), 1, priceY(14) - priceY(19)],
        ...(style === 'bars'
          ? [[right - width / 2, priceY(15) - 0.5, width / 2, 1]]
          : []),
        [right, priceY(18) - 0.5, width / 2, 1],
      ])
    }
  })

  it('leaves rising bodies hollow even when the previous close makes them red', () => {
    const ctx = draw('hollowCandles')
    const outlines = opsOf(ctx, 'strokeRect')
    expect(outlines.map((c) => c.style.strokeStyle)).toEqual([
      D.upColor,
      D.downColor,
    ])
    expect(outlines[1].args).toEqual([
      right - width / 2,
      priceY(18),
      width,
      priceY(15) - priceY(18),
    ])
    expect(
      opsOf(ctx, 'fillRect')
        .filter((c) => c.style.fillStyle === D.downColor)
        .slice(0, 2)
        .map((c) => c.args),
    ).toEqual([
      [right - 0.5, priceY(19), 1, priceY(18) - priceY(19)],
      [right - 0.5, priceY(15), 1, priceY(14) - priceY(15)],
    ])
    const falling = draw('hollowCandles', { bars })
    expect(
      opsOf(falling, 'fillRect').some(
        (c) => c.style.fillStyle === D.downColor && c.args[2] === width,
      ),
    ).toBe(true)
  })

  it('draws columns to the bottom with previous-close colours above open-close volume', () => {
    const fills = opsOf(draw('columns'), 'fillRect').slice(1, 5)
    expect(fills.map((c) => c.style.fillStyle)).toEqual([
      D.volumeUpColor,
      D.volumeUpColor,
      D.upColor,
      D.downColor,
    ])
    const y = priceY(18, 18, 20)
    expect(fills[3].args).toEqual([right - width / 2, y, width, height - y])
    expect(fills[1].args[0]).toBe(fills[3].args[0])
  })

  it('fits both measured high-low labels only with enough horizontal space', () => {
    const wide = draw('highLow')
    expect(opsOf(wide, 'fillRect')[4].args).toEqual([
      right - width / 2,
      priceY(19),
      width,
      priceY(14) - priceY(19),
    ])
    const labels = (ctx: Fake2DContext) =>
      opsOf(ctx, 'fillText').filter(
        (c) =>
          c.style.fillStyle === D.textColor &&
          Number(c.args[1]) < geometry.plotWidth &&
          Number(c.args[2]) < height,
      )
    expect(labels(wide).map((c) => c.args[0])).toEqual([
      '21.00',
      '16.00',
      '19.00',
      '14.00',
    ])
    expect(
      labels(draw('highLow', { viewport: { barSpacing: 30, rightOffset: 1 } })),
    ).toEqual([])
  })

  it('uses transformed candles directly for body, volume direction and last price', () => {
    const transformed = heikinAshi(sample)
    const ctx = draw('heikinAshi', { bars: transformed })
    expect(ctx.calls).toEqual(draw('candles', { bars: transformed }).calls)
    expect(opsOf(ctx, 'fillRect')[2].style.fillStyle).toBe(D.volumeDownColor)
    expect(opsOf(ctx, 'fillText')[0].args[0]).toBe('16.50')
  })

  it('draws emitted Line Break bodies and skips empty source slots', () => {
    const source = [10, 11, 12, 13, 12.5, 11, 10].map((close, index) => ({
      time: bars[0]!.time + index * HOUR,
      open: close,
      high: close + 1,
      low: close - 1,
      close,
      volume: index + 1,
    }))
    const transformed = lineBreak(source)
    const lineBreakCalls = draw('lineBreak', { bars: transformed }).calls
    const candleCalls = draw('candles', { bars: transformed }).calls
    expect(
      lineBreakCalls.filter((call) => call.op === 'fillRect').length,
    ).toBeLessThan(candleCalls.filter((call) => call.op === 'fillRect').length)
    expect(
      lineBreakCalls.some(
        (call) => call.op === 'fillRect' && Number(call.args[2]) > 0,
      ),
    ).toBe(true)
  })

  it('draws Renko bricks as bodies without candle wicks', () => {
    const source = [10, 12, 14].map((close, index) => ({
      time: bars[0]!.time + index * HOUR,
      open: close - 1,
      high: close,
      low: close - 1,
      close,
      volume: 10,
    }))
    const transformed = renko(source, 2)
    expect(transformed).toHaveLength(2)
    const renkoCalls = draw('renko', { bars: transformed }).calls
    const candleCalls = draw('candles', { bars: transformed }).calls
    expect(
      renkoCalls.filter((call) => call.op === 'fillRect').length,
    ).toBeLessThan(candleCalls.filter((call) => call.op === 'fillRect').length)
    expect(
      renkoCalls.some(
        (call) => call.op === 'fillRect' && Number(call.args[2]) > 0,
      ),
    ).toBe(true)
  })
})

describe('continuous prices', () => {
  const top = priceY(20, 18, 20)
  const bottom = priceY(18, 18, 20)
  const path = (ctx: Fake2DContext) =>
    ctx.calls.slice(
      ctx.calls.findIndex((c) => c.op === 'clip') + 1,
      ctx.calls.map((c) => c.op).lastIndexOf('restore'),
    )

  it.each(CHART_STYLES)(
    'clips $id and paints the full volume layer first',
    ({ id }) => {
      const ctx = draw(id)
      expect(opsOf(ctx, 'rect')[0].args).toEqual([
        0,
        0,
        geometry.plotWidth,
        height,
      ])
      const calls = path(ctx)
      const volumeColors =
        id === 'pointAndFigure' || id === 'range'
          ? [D.volumeDownColor, D.volumeUpColor]
          : [D.volumeUpColor, D.volumeUpColor]
      expect(calls.slice(0, 2).map((c) => [c.op, c.style.fillStyle])).toEqual([
        ['fillRect', volumeColors[0]],
        ['fillRect', volumeColors[1]],
      ])
      expect(calls.length).toBeGreaterThan(2)
      expect(opsOf(ctx, 'save')).toHaveLength(opsOf(ctx, 'restore').length)
    },
  )

  it('connects closes with optional markers or horizontal-first steps', () => {
    for (const style of ['line', 'lineWithMarkers', 'stepLine'] as const) {
      const calls = path(draw(style, { theme: darkTheme }))
      expect(
        calls
          .filter((c) => c.op === 'moveTo' || c.op === 'lineTo')
          .slice(0, style === 'stepLine' ? 3 : 2)
          .map((c) => c.args),
      ).toEqual([
        [left, top],
        ...(style === 'stepLine' ? [[right, top]] : []),
        [right, bottom],
      ])
      expect(calls.find((c) => c.op === 'stroke')?.style.strokeStyle).toBe(
        darkTheme.lineColor,
      )
      expect(
        calls.filter((c) => c.op === 'arc').map((c) => c.args.slice(0, 2)),
      ).toEqual(
        style === 'lineWithMarkers'
          ? [
              [left, top],
              [right, bottom],
            ]
          : [],
      )
    }
  })

  it('includes the neighbours at both edges without scaling to them', () => {
    const padded = [
      { ...sample[0], time: sample[0].time - HOUR, close: 50 },
      ...sample,
      { ...sample[1], time: sample[1].time + HOUR, close: 1 },
    ]
    const ctx = draw('line', {
      bars: padded,
      geometry: computeGeometry(120 + L.priceAxisWidth, 600),
      viewport: { barSpacing: spacing, rightOffset: -0.5 },
    })
    expect(
      path(ctx)
        .filter((c) => c.op === 'moveTo' || c.op === 'lineTo')
        .map((c) => c.args),
    ).toEqual([
      [-30, priceY(50, 18, 20)],
      [30, top],
      [90, bottom],
      [150, priceY(1, 18, 20)],
    ])
  })

  it.each([lightTheme, darkTheme])(
    'fades to the bottom in the $id theme',
    (theme) => {
      const ctx = draw('area', { theme })
      expect(opsOf(ctx, 'createLinearGradient')[0].args).toEqual([
        0,
        0,
        0,
        height,
      ])
      expect(opsOf(ctx, 'addColorStop').map((c) => c.args)).toEqual([
        [0, theme.areaTopColor],
        [1, theme.areaBottomColor],
      ])
      expect(
        path(ctx)
          .filter((c) => c.op === 'lineTo')
          .map((c) => c.args),
      ).toEqual([
        [right, bottom],
        [right, height],
        [left, height],
        [right, bottom],
      ])
    },
  )

  it('fills the two HLC bands back along the highs and lows', () => {
    const calls = path(draw('hlcArea'))
    expect(
      calls.filter((c) => c.op === 'fill').map((c) => c.style.fillStyle),
    ).toEqual([D.upFillColor, D.downFillColor])
    expect(
      calls.filter((c) => c.op === 'stroke').map((c) => c.style.strokeStyle),
    ).toEqual([D.upColor, D.downColor, D.lineColor])
    expect(
      calls
        .filter((c) => c.op === 'lineTo')
        .slice(0, 6)
        .map((c) => c.args),
    ).toEqual([
      [right, priceY(18)],
      [right, priceY(19)],
      [left, priceY(21)],
      [right, priceY(18)],
      [right, priceY(14)],
      [left, priceY(16)],
    ])
  })

  it('clips the same baseline crossing and fills to the midpoint on each side', () => {
    const calls = path(draw('baseline'))
    const middle = priceY(19, 18, 20)
    expect(calls.filter((c) => c.op === 'rect').map((c) => c.args)).toEqual([
      [0, 0, geometry.plotWidth, middle],
      [0, middle, geometry.plotWidth, height - middle],
    ])
    expect(calls.filter((c) => c.op === 'clip')).toHaveLength(2)
    expect(
      calls.filter((c) => c.op === 'fill').map((c) => c.style.fillStyle),
    ).toEqual([D.upFillColor, D.downFillColor])
    expect(
      calls.filter((c) => c.op === 'stroke').map((c) => c.style.strokeStyle),
    ).toEqual([D.upColor, D.downColor])
    const half = [
      [right, bottom],
      [right, middle],
      [left, middle],
      [right, bottom],
    ]
    expect(calls.filter((c) => c.op === 'lineTo').map((c) => c.args)).toEqual([
      ...half,
      ...half,
    ])
  })

  it.each([
    'line',
    'lineWithMarkers',
    'stepLine',
    'area',
    'hlcArea',
    'baseline',
  ] as const)('marks a lone close and clears empty %s data', (style) => {
    const single = draw(style, { bars: [sample[0]] })
    expect(opsOf(single, 'arc').map((c) => c.args.slice(0, 2))).toEqual([
      [right, priceY(20, style === 'hlcArea' ? 16 : 19, 21)],
    ])
    expect(
      single.calls
        .flatMap((c) => c.args)
        .filter((v) => typeof v === 'number')
        .every(Number.isFinite),
    ).toBe(true)
    expect(draw(style, { bars: [] }).calls.map((c) => c.op)).toEqual([
      'fillRect',
    ])
  })
})

describe('price axis layout and readings', () => {
  const inverted = {
    ...DEFAULT_PRICE_SCALE,
    side: 'left',
    inverted: true,
  } as const
  const shifted = computeGeometry(800, 600, 'left')
  const shiftedInput = {
    ...input,
    geometry: shifted,
    bars: sample,
    viewport: { barSpacing: spacing, rightOffset: 1 },
    priceScale: inverted,
  }
  const latest = (ctx: Fake2DContext) =>
    opsOf(ctx, 'fillText').find(
      (c) => c.style.fillStyle === D.crosshairLabelTextColor,
    )
  it.each([
    {
      mode: 'regular' as const,
      pricePrecision: 3,
      symbolPricePrecision: 2,
      expected: '18.000',
    },
    {
      mode: 'regular' as const,
      pricePrecision: undefined,
      symbolPricePrecision: 4,
      expected: '18.0000',
    },
    {
      mode: 'percent' as const,
      pricePrecision: 1,
      symbolPricePrecision: 6,
      expected: '-10.0%',
    },
  ])(
    'formats a Price Label like the $mode axis with effective precision',
    ({ mode, pricePrecision, symbolPricePrecision, expected }) => {
      const drawing: DrawingObject = {
        id: 'price-label',
        type: 'priceLabel',
        anchors: [{ time: sample[1]!.time, price: sample[1]!.close }],
        style: { color: '#2962ff', lineWidth: 1.5 },
        locked: false,
        hidden: false,
      }
      const main = draw('candles', {
        bars: sample,
        priceScale: { ...DEFAULT_PRICE_SCALE, mode },
        pricePrecision,
        symbolPricePrecision,
        drawings: [drawing],
      })
      expect(latest(main)?.args[0]).toBe(expected)
      expect(
        opsOf(main, 'fillText')
          .filter((call) => call.style.fillStyle === '#2962ff')
          .map((call) => call.args[0]),
      ).toContain(expected)
    },
  )
  it.each(CHART_STYLES)(
    'clips $id after shifting the plot and keeps volume at the bottom',
    ({ id }) => {
      const display = id === 'heikinAshi' ? heikinAshi(sample) : sample
      const main = draw(id, { ...shiftedInput, bars: display })
      expect(opsOf(main, 'rect')[0].args).toEqual([
        L.priceAxisWidth,
        0,
        geometry.plotWidth,
        height,
      ])
      const volumes = opsOf(main, 'fillRect').slice(1, 3)
      expect(volumes[0].args[0]).toBe(left + L.priceAxisWidth - width / 2)
      expect(
        Number(volumes[1].args[1]) + Number(volumes[1].args[3]),
      ).toBeCloseTo(height)
      expect(latest(main)?.args.slice(0, 2)).toEqual([
        display[1].close.toFixed(2),
        L.priceAxisWidth / 2,
      ])
      const axis = opsOf(main, 'fillText').filter(
        (c) =>
          Number(c.args[2]) < height && c.style.fillStyle === D.axisMinorColor,
      )
      expect(axis.length).toBeGreaterThan(0)
      expect(axis.every((c) => Number(c.args[1]) < L.priceAxisWidth)).toBe(true)
    },
  )
  it('inverts hollow wicks without filling the gap and swaps baseline colours', () => {
    const main = draw('hollowCandles', shiftedInput)
    const wick = opsOf(main, 'fillRect').slice(3, 5)
    const y = (p: number) => priceY(35 - p)
    expect(wick.map((c) => c.args.slice(1))).toEqual([
      [y(16), 1, y(17) - y(16)],
      [y(20), 1, y(21) - y(20)],
    ])
    const baseline = draw('baseline', shiftedInput)
    expect(opsOf(baseline, 'fill').map((c) => c.style.fillStyle)).toEqual([
      D.downFillColor,
      D.upFillColor,
    ])
  })
  it.each([
    ['percent', '25.00%'],
    ['indexed100', '125.00'],
    ['log', '100.00'],
  ] as const)(
    'reads %s at the same left-axis price and time',
    (mode, expected) => {
      const chart = {
        ...shiftedInput,
        chartStyle: 'line',
        bars: [
          { ...sample[0], close: 80 },
          { ...sample[1], close: 100 },
        ],
        priceScale: { ...inverted, mode },
      } as const
      const main = draw('line', chart)
      const tag = latest(main)!
      expect(tag.args[0]).toBe(expected)
      expect(tag.args[2]).toBeCloseTo(height * (1 - L.bottomMarginRatio))
      const overlay = createFake2DContext()
      renderOverlay(overlay, {
        ...chart,
        crosshair: { x: right + L.priceAxisWidth, y: Number(tag.args[2]) },
      })
      expect(latest(overlay)?.args).toEqual(tag.args)
      expect(opsOf(overlay, 'fillText')[1].args[0]).toBe('11:00')
      expect(opsOf(overlay, 'moveTo')[0].args[0]).toBe(
        right + L.priceAxisWidth + 0.5,
      )
      expect(opsOf(overlay, 'moveTo')[1].args[0]).toBe(L.priceAxisWidth)
      const axis = createFake2DContext()
      renderOverlay(axis, { ...chart, crosshair: { x: 25, y: 200 } })
      expect(axis.calls.map((c) => c.op)).toEqual(['clearRect'])
    },
  )
  it('rebases to the first visible transformed close', () => {
    const data = heikinAshi(bars)
    const priceScale = { ...DEFAULT_PRICE_SCALE, mode: 'percent' } as const
    const main = draw('heikinAshi', {
      bars: data,
      priceScale,
      geometry: computeGeometry(L.priceAxisWidth + 125, 600),
    })
    expect(latest(main)?.args[0]).toBe(
      `${((data[2].close / data[1].close - 1) * 100).toFixed(2)}%`,
    )
  })
  it('hides the latest price and its guide outside manual bounds', () => {
    const manualRange = { min: 10, max: 12 }
    const chart = { ...shiftedInput, priceScale: { ...inverted, manualRange } }
    expect(getPriceScaleInfo(chart).range).toEqual(manualRange)
    const main = draw('candles', chart)
    expect(latest(main)).toBeUndefined()
    expect(opsOf(main, 'setLineDash').map((c) => c.args[0])).not.toContainEqual(
      [1, 3],
    )
    expect(opsOf(main, 'clip')).toHaveLength(1)
  })
  it('checks only visible style prices for log and skips non-positive neighbours', () => {
    const data = [
      { ...bars[0], close: 0, low: 0 },
      { ...bars[1], low: -1 },
      bars[2],
    ]
    const chart = {
      ...shiftedInput,
      chartStyle: 'line',
      bars: data,
      geometry: computeGeometry(L.priceAxisWidth + 125, 600, 'left'),
      priceScale: { ...inverted, mode: 'log' },
    } as const
    expect(getPriceScaleInfo(chart)).toEqual({
      canLog: true,
      canRelative: true,
      range: { min: 105, max: 108 },
    })
    expect(getPriceScaleInfo({ ...chart, chartStyle: 'candles' }).canLog).toBe(
      false,
    )
    expect(getPriceScaleInfo({ ...chart, bars: [] })).toEqual({
      canLog: false,
      canRelative: false,
      range: null,
    })
    const main = draw('line', chart)
    expect(
      main.calls
        .flatMap((c) => c.args)
        .filter((v) => typeof v === 'number')
        .every(Number.isFinite),
    ).toBe(true)
  })
})

describe('renderOverlay', () => {
  it.each(CHART_STYLES)(
    'uses the same $id scale for the crosshair and last price',
    ({ id }) => {
      const pointAndFigure =
        id === 'pointAndFigure' ? pointAndFigureTestSeries() : undefined
      const range = id === 'range' ? rangeTestBars() : undefined
      const chartBars = pointAndFigure?.bars ?? range ?? sample
      const main = draw(id, { bars: chartBars, pointAndFigure })
      const tag = opsOf(main, 'fillText').find(
        (c) => c.style.fillStyle === D.crosshairLabelTextColor,
      )!
      const ctx = createFake2DContext()
      renderOverlay(ctx, {
        ...input,
        bars: chartBars,
        chartStyle: id,
        pointAndFigure,
        crosshair: { x: right, y: Number(tag.args[2]) },
      })
      expect(opsOf(ctx, 'fillText')[0].args[0]).toBe(tag.args[0])
    },
  )

  it('clears and returns without a crosshair', () => {
    const ctx = createFake2DContext()
    renderOverlay(ctx, { ...input, crosshair: null })
    expect(ctx.calls).toEqual([expect.objectContaining({ op: 'clearRect' })])
  })

  it('draws an external synchronized guide vertically without a price line', () => {
    const ctx = createFake2DContext()
    const x = geometry.plotX + right
    renderOverlay(ctx, { ...input, crosshair: null, syncedCrosshairX: x })
    const moves = opsOf(ctx, 'moveTo')
    const lines = opsOf(ctx, 'lineTo')
    expect(moves).toHaveLength(1)
    expect(lines).toHaveLength(1)
    expect(moves[0]!.args[0]).toBe(lines[0]!.args[0])
    expect(moves[0]!.args[1]).toBe(0)
    expect(lines[0]!.args[1]).toBe(geometry.plotTotalHeight)
    expect(opsOf(ctx, 'fillText')).toHaveLength(1)
    expect(opsOf(ctx, 'fillRect')).toHaveLength(1)
    expect(opsOf(ctx, 'fillRect')[0]!.args[1]).toBe(geometry.timeAxisY + 3)
  })

  it('prefers the local pointer crosshair over a synchronized guide', () => {
    const ctx = createFake2DContext()
    renderOverlay(ctx, {
      ...input,
      crosshair: { x: geometry.plotX + right, y: geometry.plotHeight / 2 },
      syncedCrosshairX: geometry.plotX + 10,
    })
    expect(opsOf(ctx, 'moveTo')).toHaveLength(2)
    expect(opsOf(ctx, 'lineTo')).toHaveLength(2)
    expect(opsOf(ctx, 'fillText')).toHaveLength(2)
  })

  it('draws a pinned measurement without a crosshair and clamps its readout', () => {
    const ctx = createFake2DContext()
    const measurement = {
      start: { time: bars[0]!.time, price: 100 },
      end: { time: bars[2]!.time, price: 110 },
      dragging: false,
      tickSize: 0.1,
    }
    renderOverlay(ctx, { ...input, crosshair: null, measurement })

    expect(
      opsOf(ctx, 'fillRect').some(
        (call) => call.style.fillStyle === D.upFillColor,
      ),
    ).toBe(true)
    expect(opsOf(ctx, 'strokeRect')).toHaveLength(1)
    expect(opsOf(ctx, 'arc')).toHaveLength(2)
    const readout = opsOf(ctx, 'fillRect').find(
      (call) => call.style.fillStyle === D.crosshairLabelBackground,
    )!
    expect(readout.args[0]).toBeGreaterThanOrEqual(geometry.plotX + 4)
    expect(
      Number(readout.args[0]) + Number(readout.args[2]),
    ).toBeLessThanOrEqual(geometry.plotX + geometry.plotWidth - 3)
    expect(Number(readout.args[1])).toBeGreaterThanOrEqual(4)
    expect(
      Number(readout.args[1]) + Number(readout.args[3]),
    ).toBeLessThanOrEqual(geometry.plotHeight - 3)
    expect(
      opsOf(ctx, 'fillText').some((call) =>
        String(call.args[0]).includes('+10.00 (+10.00%)'),
      ),
    ).toBe(true)
  })

  it('uses the down color and signed values for a descending measurement', () => {
    const ctx = createFake2DContext()
    renderOverlay(ctx, {
      ...input,
      crosshair: null,
      measurement: {
        start: { time: bars[0]!.time, price: 110 },
        end: { time: bars[1]!.time, price: 100 },
        dragging: true,
        tickSize: null,
      },
    })
    expect(
      opsOf(ctx, 'fillRect').some(
        (call) => call.style.fillStyle === D.downFillColor,
      ),
    ).toBe(true)
    expect(
      opsOf(ctx, 'fillText').some((call) =>
        String(call.args[0]).includes('−10.00 (−9.09%)'),
      ),
    ).toBe(true)
  })

  it('reprojects pinned measurement anchors with the viewport', () => {
    const measurement = {
      start: { time: bars[0]!.time, price: 100 },
      end: { time: bars[2]!.time, price: 110 },
      dragging: false,
      tickSize: null,
    }
    const first = createFake2DContext()
    renderOverlay(first, { ...input, crosshair: null, measurement })
    const firstStart = opsOf(first, 'moveTo')[0]!.args[0]
    const firstLabel = opsOf(first, 'fillText').find((call) =>
      String(call.args[0]).includes('+10.00 (+10.00%)'),
    )!.args[0]

    const zoomed = createFake2DContext()
    renderOverlay(zoomed, {
      ...input,
      viewport: { ...viewport, rightOffset: viewport.rightOffset + 2 },
      crosshair: null,
      measurement,
    })
    const zoomedStart = opsOf(zoomed, 'moveTo')[0]!.args[0]
    const zoomedLabel = opsOf(zoomed, 'fillText').find((call) =>
      String(call.args[0]).includes('+10.00 (+10.00%)'),
    )!.args[0]

    expect(zoomedStart).not.toBe(firstStart)
    expect(zoomedLabel).toBe(firstLabel)
  })

  it('draws crosshair lines and both axis tags', () => {
    const ctx = createFake2DContext()
    renderOverlay(ctx, { ...input, crosshair: { x: 400, y: 300 } })
    expect(opsOf(ctx, 'stroke').length).toBeGreaterThanOrEqual(1)
    const texts = opsOf(ctx, 'fillText')
    expect(texts.length).toBe(2)
    const tags = opsOf(ctx, 'fillRect').filter(
      (c) => c.style.fillStyle === D.crosshairLabelBackground,
    )
    expect(tags.length).toBe(2)
  })

  it('uses configured crosshair color and line style without changing axis labels', () => {
    const defaults = createFake2DContext()
    const custom = createFake2DContext()
    const crosshair = { x: 400, y: 300 }
    renderOverlay(defaults, { ...input, crosshair })
    renderOverlay(custom, {
      ...input,
      crosshair,
      crosshairColor: '#ff00aa',
      crosshairLineStyle: 'solid',
    })
    expect(opsOf(defaults, 'fillText').map((call) => call.args[0])).toEqual(
      opsOf(custom, 'fillText').map((call) => call.args[0]),
    )
    expect(opsOf(defaults, 'setLineDash')[0]?.args[0]).toEqual([4, 4])
    expect(opsOf(custom, 'stroke')[0]?.style.strokeStyle).toBe('#ff00aa')
    expect(opsOf(custom, 'setLineDash')[0]?.args[0]).toEqual([])

    const dotted = createFake2DContext()
    renderOverlay(dotted, {
      ...input,
      crosshair: null,
      syncedCrosshairX: 400,
      crosshairColor: '#00aaff',
      crosshairLineStyle: 'dotted',
    })
    expect(opsOf(dotted, 'stroke')[0]?.style.strokeStyle).toBe('#00aaff')
    expect(opsOf(dotted, 'setLineDash')[0]?.args[0]).toEqual([1, 3])

    const invalid = createFake2DContext()
    renderOverlay(invalid, {
      ...input,
      crosshair,
      crosshairLineStyle: 'invalid' as unknown as 'solid' | 'dashed' | 'dotted',
    })
    expect(opsOf(invalid, 'stroke')[0]?.style.strokeStyle).toBe(
      D.crosshairColor,
    )
    expect(opsOf(invalid, 'setLineDash')[0]?.args[0]).toEqual([4, 4])
  })

  it('formats the crosshair time in the selected timezone', () => {
    const ctx = createFake2DContext()
    renderOverlay(ctx, {
      ...input,
      crosshair: { x: 400, y: 300 },
      displayTimeZone: 'America/New_York',
    })
    const labels = opsOf(ctx, 'fillText').map((call) => String(call.args[0]))
    expect(labels.some((label) => /^0[5-7]:\d{2}/.test(label))).toBe(true)
  })

  it('snaps the vertical line to the nearest bar', () => {
    const ctx = createFake2DContext()
    const centre = 400
    renderOverlay(ctx, { ...input, crosshair: { x: centre + 3, y: 300 } })
    const verticals = opsOf(ctx, 'moveTo').filter((c) => c.args[1] === 0)
    expect(verticals.length).toBeGreaterThan(0)
  })
})

function fillsAtRightAxis(fills: ReturnType<typeof opsOf>) {
  return fills.filter((c) => (c.args[0] as number) >= geometry.plotWidth)
}
