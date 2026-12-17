import { clamp } from './model.js'
import type { Bar, ViewportBounds, ViewportState } from './model.js'
import {
  barCentreX,
  indexAtX,
  createPriceScale,
  type PriceScale,
  type PriceScaleState,
  visibleIndexRange,
  volumeMaxOf,
  volumeToY,
} from './scale.js'
import { scaleTicks, timeTicks } from './ticks.js'
import type { PriceTick, TimeTick } from './ticks.js'
import { CHART_LAYOUT as L } from './defaults.js'
import type { ChartTheme } from './theme.js'
import { priceRangeForStyle, type ChartStyle } from './seriesStyles.js'
import {
  normalizeComparisonSeries,
  type ComparisonSeries,
  type NormalizedComparisonSeries,
} from './comparison.js'
import type { IndicatorResult } from './indicators/calculate.js'
import {
  layoutIndicatorPanes,
  type IndicatorPaneRect,
} from './indicators/layout.js'
import { renderIndicatorPane } from './indicators/indicatorRenderer.js'
import { drawDrawings, type DrawingPreview } from './drawings/renderer.js'
import type { DrawingObject } from './drawings/types.js'
import { drawingAnchorToPoint } from './drawings/coordinates.js'
import { formatMeasurementLabel, measureRange } from './measurement.js'
import type { MeasurementState } from './measurement.js'
import { formatTimeLabel, hasRepeatedLocalTime } from './timeZones.js'
import type { ChartMark, TimescaleMark } from './datafeed.js'

const TAG_HEIGHT = 18
const MARK_SIZE = 18

/** Pixel rectangles the renderer draws into. */
export interface ChartGeometry {
  width: number
  height: number
  plotX: number
  plotWidth: number
  /** Height reserved for the main price area. */
  plotHeight: number
  /** Total data area above the shared time axis. */
  plotTotalHeight: number
  /** Top of the optional time-scale mark row. */
  timescaleMarksY: number | null
  timeAxisY: number
  indicatorPanes: readonly IndicatorPaneRect[]
}

export function computeGeometry(
  width: number,
  height: number,
  side: PriceScaleState['side'] = 'right',
  separatePaneCount = 0,
  timescaleMarkCount = 0,
): ChartGeometry {
  const markHeight = timescaleMarkCount > 0 ? L.timescaleMarkHeight : 0
  const total = height - L.timeAxisHeight - markHeight
  const layout = layoutIndicatorPanes(total, separatePaneCount)
  return {
    width,
    height,
    plotX: side === 'left' ? L.priceAxisWidth : 0,
    plotWidth: width - L.priceAxisWidth,
    plotHeight: layout.priceHeight,
    plotTotalHeight: total,
    timescaleMarksY: markHeight > 0 ? total : null,
    timeAxisY: total + markHeight,
    indicatorPanes: layout.panes,
  }
}

/** Viewport clamp bounds derived from the geometry and layout constants. */
export function createViewportBounds(
  plotWidth: number,
  barCount = 0,
): ViewportBounds {
  return {
    barCount,
    plotWidth,
    minBarSpacing: L.minBarSpacing,
    maxBarSpacing: L.maxBarSpacing,
    rightMarginRatio: L.rightMarginRatio,
  }
}

export interface MainRenderInput {
  bars: readonly Bar[]
  chartStyle?: ChartStyle
  priceScale?: PriceScaleState
  viewport: ViewportState
  geometry: ChartGeometry
  theme: ChartTheme
  comparisons?: readonly ComparisonSeries[]
  indicators?: readonly IndicatorResult[]
  drawings?: readonly DrawingObject[]
  drawingPreview?: DrawingPreview | null
  selectedDrawingId?: string | null
  hideDrawings?: boolean
  lockAllDrawings?: boolean
  displayTimeZone?: string
}

export interface OverlayRenderInput extends MainRenderInput {
  /** Pointer position in canvas CSS pixels, or null when the pointer is away. */
  crosshair: { x: number; y: number } | null
  measurement?: MeasurementState | null
}

export interface Scene extends MainRenderInput {
  chartStyle: ChartStyle
  x: (index: number) => number
  y: (price: number) => number
  first: number
  last: number
  scale: PriceScale
  comparisonLines: readonly NormalizedComparisonSeries[]
  step: number
  priceTickList: PriceTick[]
  timeTickList: TimeTick[]
  spanMs: number
}

export interface PositionedMark {
  key: string
  kind: 'chart' | 'timescale'
  left: number
  top: number
  mark: ChartMark | TimescaleMark
}

const font = (theme: ChartTheme, bold: boolean): string =>
  `${bold ? 'bold ' : ''}${L.fontSize}px ${theme.fontFamily}`

/** Formats prices with two decimals, more when the tick step is fine. */
export function formatPrice(value: number, step: number): string {
  const decimals =
    step >= 1 ? 2 : Math.min(6, Math.max(2, Math.ceil(-Math.log10(step)) + 1))
  return value.toFixed(decimals)
}

function visibleScale(input: MainRenderInput) {
  const { bars, viewport, geometry, chartStyle = 'candles' } = input
  if (bars.length === 0 || geometry.plotWidth <= 0) return null
  const { first, last } = visibleIndexRange(
    bars.length,
    viewport,
    geometry.plotWidth,
  )
  if (last < first) return null
  const range = priceRangeForStyle(bars.slice(first, last + 1), chartStyle)
  const comparisonLines = (input.comparisons ?? []).map((comparison) =>
    normalizeComparisonSeries(bars, comparison, first, last),
  )
  if (range) {
    for (const comparison of comparisonLines) {
      for (const point of comparison.points) {
        if (input.priceScale?.mode === 'log' && point.normalizedPrice <= 0)
          continue
        range.min = Math.min(range.min, point.normalizedPrice)
        range.max = Math.max(range.max, point.normalizedPrice)
      }
    }
    for (const indicator of input.indicators ?? []) {
      if (indicator.definition.pane !== 'overlay') continue
      for (const plot of indicator.definition.plots) {
        for (let index = first; index <= last; index += 1) {
          const value = indicator.points[index]?.values[plot.id]
          if (typeof value !== 'number' || !Number.isFinite(value)) continue
          if (input.priceScale?.mode === 'log' && value <= 0) continue
          range.min = Math.min(range.min, value)
          range.max = Math.max(range.max, value)
        }
      }
    }
  }
  const scale = createPriceScale(
    range,
    bars[first].close,
    geometry.plotHeight,
    input.priceScale,
  )
  return scale && { first, last, scale, comparisonLines }
}

export function getPriceScaleInfo(input: MainRenderInput) {
  const scale = visibleScale(input)?.scale
  return {
    canLog: scale?.canLog ?? false,
    canRelative: scale?.canRelative ?? false,
    range: scale?.range ?? null,
  }
}

export function prepareScene(input: MainRenderInput): Scene | null {
  const { bars, viewport, geometry, chartStyle = 'candles' } = input
  const visible = visibleScale(input)
  if (!visible) return null
  const { first, last, scale } = visible
  const priceTickList = scaleTicks(scale, geometry.plotHeight / 60)
  const step =
    priceTickList.length > 1
      ? scale.labelValue(priceTickList[1].value) -
        scale.labelValue(priceTickList[0].value)
      : (scale.labelValue(scale.range.max) -
          scale.labelValue(scale.range.min)) /
        10
  const displayTimeZone = input.displayTimeZone ?? 'UTC'
  const timeTickList = timeTicks(
    bars,
    first,
    last,
    geometry.plotWidth / 90,
    displayTimeZone,
  )
  const spanMs = bars[last].time - bars[first].time
  return {
    ...input,
    chartStyle,
    x: (index) =>
      geometry.plotX +
      barCentreX(index, bars.length - 1, viewport, geometry.plotWidth),
    y: scale.toY,
    ...visible,
    step,
    priceTickList,
    timeTickList,
    spanMs,
  }
}

/** Positions event markers in the chart's existing time and price mappings. */
export function positionMarks(
  scene: Scene,
  chartMarks: readonly ChartMark[],
  timescaleMarks: readonly TimescaleMark[],
): PositionedMark[] {
  const { bars, first, last, geometry } = scene
  const positions: PositionedMark[] = []
  if (geometry.plotWidth < MARK_SIZE || geometry.plotHeight < MARK_SIZE)
    return positions
  const visibleIndexByTime = new Map<number, number>()
  for (let index = first; index <= last; index += 1)
    visibleIndexByTime.set(bars[index]!.time, index)

  const countByBar = new Map<number, number>()
  for (const mark of chartMarks) {
    const index = visibleIndexByTime.get(mark.time)
    if (index === undefined) continue
    const stack = countByBar.get(index) ?? 0
    if (stack >= 10) continue
    countByBar.set(index, stack + 1)
    const maxTop = Math.max(0, geometry.plotHeight - MARK_SIZE)
    const desiredTop =
      scene.y(bars[index]!.high) - MARK_SIZE - 4 - stack * (MARK_SIZE + 2)
    const top =
      desiredTop < 0
        ? Math.min(maxTop, stack * (MARK_SIZE + 2))
        : Math.min(maxTop, desiredTop)
    const left = clamp(
      scene.x(index) - MARK_SIZE / 2,
      geometry.plotX,
      geometry.plotX + geometry.plotWidth - MARK_SIZE,
    )
    positions.push({
      key: `chart:${mark.id}`,
      kind: 'chart',
      left,
      top,
      mark,
    })
  }

  if (geometry.timescaleMarksY === null || geometry.plotWidth < MARK_SIZE)
    return positions

  const timeX = (time: number): number | null => {
    const firstBar = bars[first]!
    const lastBar = bars[last]!
    if (time < firstBar.time || time > lastBar.time) return null
    let low = first
    let high = last
    while (low < high) {
      const middle = Math.floor((low + high) / 2)
      if (bars[middle]!.time < time) low = middle + 1
      else high = middle
    }
    if (bars[low]!.time === time || low === first) return scene.x(low)
    const leftIndex = low - 1
    const leftTime = bars[leftIndex]!.time
    const rightTime = bars[low]!.time
    const ratio =
      rightTime === leftTime ? 0 : (time - leftTime) / (rightTime - leftTime)
    return scene.x(leftIndex) + (scene.x(low) - scene.x(leftIndex)) * ratio
  }
  const sortedTimescale = timescaleMarks
    .map((mark, order) => ({ mark, order }))
    .sort((a, b) => a.mark.time - b.mark.time || a.order - b.order)
  let rightEdge = -Infinity
  for (const { mark } of sortedTimescale) {
    const centre = timeX(mark.time)
    if (centre === null) continue
    const left = centre - MARK_SIZE / 2
    if (
      left < geometry.plotX ||
      left + MARK_SIZE > geometry.plotX + geometry.plotWidth ||
      left < rightEdge + 2
    )
      continue
    rightEdge = left + MARK_SIZE
    positions.push({
      key: `timescale:${mark.id}`,
      kind: 'timescale',
      left,
      top:
        geometry.timescaleMarksY +
        Math.max(0, (L.timescaleMarkHeight - MARK_SIZE) / 2),
      mark,
    })
  }
  return positions
}

function priceLabel(scene: Scene, price: number): string {
  const value = scene.scale.labelValue(price)
  const suffix = scene.scale.mode === 'percent' ? '%' : ''
  const text = formatPrice(value, scene.step).replace(/^-0\.0+$/, (match) =>
    match.slice(1),
  )
  if (value !== 0 && Number(text) === 0 && Math.abs(value) > scene.step * 1e-8)
    return value.toExponential(2) + suffix
  return text + suffix
}

function axisLeft(geometry: ChartGeometry) {
  return geometry.plotX ? 0 : geometry.plotWidth
}

function drawPriceTag(
  ctx: CanvasRenderingContext2D,
  geometry: ChartGeometry,
  theme: ChartTheme,
  y: number,
  text: string,
  bg: string,
): void {
  const width = L.priceAxisWidth - 8
  const left = axisLeft(geometry) + 4
  ctx.fillStyle = bg
  ctx.fillRect(left, y - TAG_HEIGHT / 2, width, TAG_HEIGHT)
  ctx.fillStyle = theme.crosshairLabelTextColor
  ctx.font = font(theme, false)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, left + width / 2, y, width - 4)
}

function drawTimeTag(
  ctx: CanvasRenderingContext2D,
  geometry: ChartGeometry,
  theme: ChartTheme,
  x: number,
  text: string,
  bg: string,
): void {
  const width = Math.min(ctx.measureText(text).width + 12, geometry.plotWidth)
  const left = clamp(
    x - width / 2,
    geometry.plotX,
    geometry.plotX + geometry.plotWidth - width,
  )
  ctx.fillStyle = bg
  ctx.fillRect(left, geometry.timeAxisY + 3, width, L.timeAxisHeight - 6)
  ctx.fillStyle = theme.crosshairLabelTextColor
  ctx.font = font(theme, false)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(
    text,
    left + width / 2,
    geometry.timeAxisY + 3 + (L.timeAxisHeight - 6) / 2,
    Math.max(1, width - 8),
  )
}

function priceColor(scene: Scene, index: number): string {
  const {
    bars,
    chartStyle: style,
    theme,
    scale: { range },
  } = scene
  const bar = bars[index]
  if (style === 'baseline')
    return bar.close >= (range.min + range.max) / 2
      ? theme.upColor
      : theme.downColor
  if (
    style === 'line' ||
    style === 'lineWithMarkers' ||
    style === 'stepLine' ||
    style === 'area' ||
    style === 'hlcArea'
  )
    return theme.lineColor
  const reference =
    (style === 'columns' || style === 'hollowCandles') && index > 0
      ? bars[index - 1].close
      : bar.open
  return bar.close >= reference ? theme.upColor : theme.downColor
}

function drawPriceBars(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  width: number,
): void {
  const {
    bars,
    first,
    last,
    geometry,
    viewport,
    chartStyle: style,
    theme,
    x,
    y,
  } = scene
  if (style === 'highLow') {
    ctx.font = font(theme, false)
    ctx.textAlign = 'center'
  }
  for (let i = first; i <= last; i += 1) {
    const bar = bars[i]
    const centre = x(i)
    const left = centre - width / 2
    const close = y(bar.close)
    const color = priceColor(scene, i)
    ctx.fillStyle = color
    if (style === 'columns') {
      ctx.fillRect(left, close, width, geometry.plotHeight - close)
      continue
    }
    const inverted = scene.priceScale?.inverted
    const upperPrice = inverted ? bar.low : bar.high
    const lowerPrice = inverted ? bar.high : bar.low
    const high = y(upperPrice)
    const low = y(lowerPrice)
    const height = Math.max(1, low - high)
    if (style === 'highLow') {
      ctx.fillRect(left, high, width, height)
      const upper = priceLabel(scene, upperPrice)
      const lower = priceLabel(scene, lowerPrice)
      if (
        Math.max(ctx.measureText(upper).width, ctx.measureText(lower).width) +
          4 <=
        viewport.barSpacing
      ) {
        ctx.fillStyle = theme.textColor
        ctx.textBaseline = 'bottom'
        ctx.fillText(upper, centre, high - 2)
        ctx.textBaseline = 'top'
        ctx.fillText(lower, centre, low + 2)
      }
      continue
    }
    const open = y(bar.open)
    if (style === 'bars' || style === 'hlcBars') {
      ctx.fillRect(centre - 0.5, high, 1, height)
      if (style === 'bars') ctx.fillRect(left, open - 0.5, width / 2, 1)
      ctx.fillRect(centre, close - 0.5, width / 2, 1)
      continue
    }
    const top = Math.min(open, close)
    const bodyHeight = Math.max(1, Math.abs(open - close))
    if (style === 'hollowCandles' && bar.close >= bar.open) {
      // Leave the interior transparent, including the gap between the wicks.
      ctx.fillRect(centre - 0.5, high, 1, top - high)
      const bottom = Math.max(open, close)
      ctx.fillRect(centre - 0.5, bottom, 1, low - bottom)
      ctx.strokeStyle = color
      ctx.strokeRect(left, top, width, bodyHeight)
    } else {
      ctx.fillRect(centre - 0.5, high, 1, height)
      ctx.fillRect(left, top, width, bodyHeight)
    }
  }
}

function drawContinuous(ctx: CanvasRenderingContext2D, scene: Scene): void {
  const {
    bars,
    chartStyle: style,
    theme,
    x,
    y,
    geometry,
    scale: { range, mode },
  } = scene
  // Extend to adjacent samples without including them in the visible range.
  const available = (bar: Bar | undefined) =>
    bar && (mode !== 'log' || (style === 'hlcArea' ? bar.low : bar.close) > 0)
  const first = available(bars[scene.first - 1]) ? scene.first - 1 : scene.first
  const last = available(bars[scene.last + 1]) ? scene.last + 1 : scene.last
  const { plotWidth, plotHeight } = geometry
  ctx.lineWidth = 2
  ctx.lineJoin = 'round'

  function markers(color: string) {
    ctx.fillStyle = color
    ctx.beginPath()
    for (let i = scene.first; i <= scene.last; i++) {
      const cy = y(bars[i].close)
      ctx.moveTo(x(i) + 3, cy)
      ctx.arc(x(i), cy, 3, 0, 2 * Math.PI)
    }
    ctx.fill()
  }
  if (first === last) {
    markers(priceColor(scene, first))
    return
  }

  type Field = 'high' | 'low' | 'close'
  function trace(field: Field) {
    ctx.beginPath()
    ctx.moveTo(x(first), y(bars[first][field]))
    for (let i = first + 1; i <= last; i++) {
      if (style === 'stepLine') ctx.lineTo(x(i), y(bars[i - 1].close))
      ctx.lineTo(x(i), y(bars[i][field]))
    }
  }
  function stroke(field: Field, color: string) {
    ctx.strokeStyle = color
    trace(field)
    ctx.stroke()
  }
  function fillTo(boundary: number | Field, color: string | CanvasGradient) {
    ctx.fillStyle = color
    trace('close')
    if (typeof boundary === 'number') {
      ctx.lineTo(x(last), boundary)
      ctx.lineTo(x(first), boundary)
    } else {
      for (let i = last; i >= first; i--) ctx.lineTo(x(i), y(bars[i][boundary]))
    }
    ctx.closePath()
    ctx.fill()
  }
  if (style === 'baseline') {
    const middle = y((range.min + range.max) / 2)
    // Reuse the same crossing segments on both sides of the split.
    for (const upper of [true, false]) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(
        geometry.plotX,
        upper ? 0 : middle,
        plotWidth,
        upper ? middle : plotHeight - middle,
      )
      ctx.clip()
      const above = scene.priceScale?.inverted ? !upper : upper
      fillTo(middle, above ? theme.upFillColor : theme.downFillColor)
      stroke('close', above ? theme.upColor : theme.downColor)
      ctx.restore()
    }
    return
  }
  if (style === 'hlcArea') {
    fillTo('high', theme.upFillColor)
    fillTo('low', theme.downFillColor)
    stroke('high', theme.upColor)
    stroke('low', theme.downColor)
  } else if (style === 'area') {
    const gradient = ctx.createLinearGradient(0, 0, 0, plotHeight)
    gradient.addColorStop(0, theme.areaTopColor)
    gradient.addColorStop(1, theme.areaBottomColor)
    fillTo(plotHeight, gradient)
  }
  stroke('close', theme.lineColor)
  if (style === 'lineWithMarkers') markers(theme.lineColor)
}

/** Draw indicator plots using a prepared scene's shared x and price mappings. */
export function drawIndicatorPlots(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  indicators: readonly IndicatorResult[],
): void {
  const { first, last, geometry, x, y, scale, viewport } = scene
  const timeIndexes = new Map(scene.bars.map((bar, index) => [bar.time, index]))
  ctx.save()
  ctx.beginPath()
  ctx.rect(geometry.plotX, 0, geometry.plotWidth, geometry.plotHeight)
  ctx.clip()
  for (const indicator of indicators) {
    for (const plot of indicator.definition.plots) {
      ctx.save()
      ctx.strokeStyle = plot.color
      ctx.fillStyle = plot.color
      if (plot.type === 'line') {
        ctx.lineWidth = 1.5
        ctx.lineJoin = 'round'
        let drawing = false
        for (const point of indicator.points) {
          const index = timeIndexes.get(point.time)
          const value = point.values[plot.id]
          const valid =
            index !== undefined &&
            index >= first &&
            index <= last &&
            typeof value === 'number' &&
            Number.isFinite(value) &&
            (scale.mode !== 'log' || value > 0)
          if (!valid) {
            if (drawing) ctx.stroke()
            drawing = false
            continue
          }
          if (!drawing) {
            ctx.beginPath()
            ctx.moveTo(x(index), y(value))
            drawing = true
          } else {
            ctx.lineTo(x(index), y(value))
          }
        }
        if (drawing) ctx.stroke()
      } else {
        const baseline =
          scale.mode === 'log' || scale.range.min > 0 || scale.range.max < 0
            ? scale.range.min
            : 0
        const baseY = y(baseline)
        const barWidth = Math.max(1, viewport.barSpacing * L.bodyWidthRatio)
        for (const point of indicator.points) {
          const index = timeIndexes.get(point.time)
          const value = point.values[plot.id]
          if (
            index === undefined ||
            index < first ||
            index > last ||
            typeof value !== 'number' ||
            !Number.isFinite(value) ||
            (scale.mode === 'log' && value <= 0)
          )
            continue
          const valueY = y(value)
          ctx.fillRect(
            x(index) - barWidth / 2,
            Math.min(valueY, baseY),
            barWidth,
            Math.max(1, Math.abs(baseY - valueY)),
          )
        }
      }
      ctx.restore()
    }
  }
  ctx.restore()
}

function drawComparisonLines(ctx: CanvasRenderingContext2D, scene: Scene) {
  for (const comparison of scene.comparisonLines) {
    if (comparison.points.length < 2) continue
    ctx.save()
    ctx.strokeStyle = comparison.color
    ctx.lineWidth = 1.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    let previousIndex: number | null = null
    for (const point of comparison.points) {
      const x = scene.x(point.index)
      const y = scene.y(point.normalizedPrice)
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      if (previousIndex === null || point.index !== previousIndex + 1)
        ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
      previousIndex = point.index
    }
    ctx.stroke()
    ctx.restore()
  }
}

/** Draws the static layer: background, grid, volume, prices, and both axes. */
export function renderMain(
  ctx: CanvasRenderingContext2D,
  input: MainRenderInput,
): void {
  const { geometry, theme } = input
  ctx.fillStyle = theme.background
  ctx.fillRect(0, 0, geometry.width, geometry.height)
  const scene = prepareScene(input)
  if (!scene) return
  const {
    bars,
    geometry: plot,
    chartStyle: style,
    x,
    y,
    priceTickList,
    timeTickList,
  } = scene
  const end = plot.plotX + plot.plotWidth

  // Grid lines (dotted, behind the data).
  ctx.strokeStyle = theme.gridColor
  ctx.lineWidth = 1
  ctx.setLineDash([1, 2])
  ctx.beginPath()
  for (const tick of priceTickList) {
    const row = Math.round(y(tick.value)) + 0.5
    ctx.moveTo(plot.plotX, row)
    ctx.lineTo(end, row)
  }
  for (const tick of timeTickList) {
    const column = Math.round(x(tick.index)) + 0.5
    if (column < plot.plotX + 0.5 || column > end) continue
    ctx.moveTo(column, 0)
    ctx.lineTo(column, plot.plotTotalHeight)
  }
  ctx.stroke()
  ctx.setLineDash([])

  // Clip both layers together, then restore before drawing the axis tags.
  ctx.save()
  ctx.beginPath()
  ctx.rect(plot.plotX, 0, plot.plotWidth, plot.plotHeight)
  ctx.clip()
  const bodyWidth = Math.max(1, scene.viewport.barSpacing * L.bodyWidthRatio)
  const maxVolume = volumeMaxOf(bars.slice(scene.first, scene.last + 1))
  if (maxVolume > 0) {
    for (let i = scene.first; i <= scene.last; i += 1) {
      const bar = bars[i]
      const centre = x(i)
      ctx.fillStyle =
        bar.close >= bar.open ? theme.volumeUpColor : theme.volumeDownColor
      const volumeTop = volumeToY(
        bar.volume,
        maxVolume,
        plot.plotHeight,
        L.volumeHeightRatio,
      )
      ctx.fillRect(
        centre - bodyWidth / 2,
        volumeTop,
        bodyWidth,
        plot.plotHeight - volumeTop,
      )
    }
  }
  switch (style) {
    case 'line':
    case 'lineWithMarkers':
    case 'stepLine':
    case 'area':
    case 'hlcArea':
    case 'baseline':
      drawContinuous(ctx, scene)
      break
    default:
      drawPriceBars(ctx, scene, bodyWidth)
  }
  drawComparisonLines(ctx, scene)
  const overlayIndicators = (scene.indicators ?? []).filter(
    (indicator) => indicator.definition.pane === 'overlay',
  )
  if (overlayIndicators.length > 0)
    drawIndicatorPlots(ctx, scene, overlayIndicators)
  if (scene.drawings?.length || scene.drawingPreview) {
    drawDrawings(ctx, {
      bars,
      viewport: scene.viewport,
      geometry: plot,
      scale: scene.scale,
      theme,
      objects: scene.drawings ?? [],
      selectedId: scene.selectedDrawingId,
      preview: scene.drawingPreview,
      hideAll: scene.hideDrawings,
      lockAll: scene.lockAllDrawings,
    })
  }
  ctx.restore()

  const paneIndicators = (scene.indicators ?? []).filter(
    (indicator) => indicator.definition.pane === 'separate',
  )
  for (let index = 0; index < plot.indicatorPanes.length; index++) {
    const indicator = paneIndicators[index]
    const pane = plot.indicatorPanes[index]
    if (!indicator || !pane) continue
    renderIndicatorPane(ctx, {
      bars,
      viewport: scene.viewport,
      plotX: plot.plotX,
      plotWidth: plot.plotWidth,
      axisSide: input.priceScale?.side ?? 'right',
      pane,
      indicator,
      theme,
      timeZone: input.displayTimeZone ?? 'UTC',
    })
  }

  // Last close: dashed line across the plot plus a tag on the price axis.
  const lastBar = bars[bars.length - 1]
  const lastY = y(lastBar.close)
  const tagVisible = lastY >= 0 && lastY <= plot.plotHeight
  if (tagVisible) {
    const color = priceColor(scene, bars.length - 1)
    ctx.strokeStyle = color
    ctx.setLineDash([1, 3])
    ctx.beginPath()
    ctx.moveTo(plot.plotX, Math.round(lastY) + 0.5)
    ctx.lineTo(end, Math.round(lastY) + 0.5)
    ctx.stroke()
    ctx.setLineDash([])
    drawPriceTag(
      ctx,
      plot,
      theme,
      lastY,
      priceLabel(scene, lastBar.close),
      color,
    )
  }

  // Price axis labels: major ticks are bold, minor ticks are muted.
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  for (const tick of priceTickList) {
    const row = y(tick.value)
    if (row < -8 || row > plot.plotHeight + 8) continue
    if (tagVisible && Math.abs(row - lastY) < (TAG_HEIGHT + L.fontSize) / 2)
      continue
    ctx.font = font(theme, tick.major)
    ctx.fillStyle = tick.major ? theme.axisMajorColor : theme.axisMinorColor
    ctx.fillText(
      priceLabel(scene, tick.value),
      axisLeft(plot) + 6,
      row,
      L.priceAxisWidth - 12,
    )
  }

  // Time axis labels.
  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  let rightEdge = -Infinity
  for (const tick of timeTickList) {
    const column = x(tick.index)
    ctx.font = font(theme, tick.major)
    const half = ctx.measureText(tick.label).width / 2
    if (half * 2 + 4 > plot.plotWidth) continue
    const position = clamp(column, plot.plotX + half + 2, end - half - 2)
    if (position - half < rightEdge + 6) continue
    rightEdge = position + half
    ctx.fillStyle = tick.major ? theme.axisMajorColor : theme.axisMinorColor
    ctx.fillText(tick.label, position, plot.timeAxisY + 7)
  }
}

/** Draws the interactive layer: crosshair lines and their axis tags. */
export function renderOverlay(
  ctx: CanvasRenderingContext2D,
  input: OverlayRenderInput,
): void {
  const { geometry, theme } = input
  ctx.clearRect(0, 0, geometry.width, geometry.height)
  if (!input.crosshair && !input.measurement) return
  const scene = prepareScene(input)
  if (!scene) return
  if (input.measurement) drawMeasurement(ctx, scene, input.measurement)
  if (!input.crosshair) return
  const { bars, viewport, scale, spanMs } = scene
  const { x, y } = input.crosshair
  const end = geometry.plotX + geometry.plotWidth
  if (x < geometry.plotX || x > end || y < 0 || y > geometry.plotTotalHeight)
    return
  const rawIndex = Math.round(
    indexAtX(x - geometry.plotX, bars.length - 1, viewport, geometry.plotWidth),
  )
  const index = clamp(rawIndex, scene.first, scene.last)
  const centre = scene.x(index)

  ctx.strokeStyle = theme.crosshairColor
  ctx.lineWidth = 1
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(Math.round(centre) + 0.5, 0)
  ctx.lineTo(Math.round(centre) + 0.5, geometry.plotTotalHeight)
  ctx.moveTo(geometry.plotX, Math.round(y) + 0.5)
  ctx.lineTo(end, Math.round(y) + 0.5)
  ctx.stroke()
  ctx.setLineDash([])

  if (y < geometry.plotHeight)
    drawPriceTag(
      ctx,
      geometry,
      theme,
      y,
      priceLabel(scene, scale.fromY(y)),
      theme.crosshairLabelBackground,
    )
  drawTimeTag(
    ctx,
    geometry,
    theme,
    centre,
    formatTimeLabel(
      bars[index].time,
      input.displayTimeZone ?? 'UTC',
      spanMs,
      hasRepeatedLocalTime(bars, index, input.displayTimeZone ?? 'UTC'),
    ),
    theme.crosshairLabelBackground,
  )
}

function drawMeasurement(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  measurement: MeasurementState,
): void {
  const { bars, viewport, geometry, scale, theme } = scene
  const start = drawingAnchorToPoint(
    measurement.start,
    bars,
    viewport,
    geometry,
    scale,
  )
  const end = drawingAnchorToPoint(
    measurement.end,
    bars,
    viewport,
    geometry,
    scale,
  )
  if (!start || !end) return

  const metrics = measureRange(
    bars,
    measurement.start,
    measurement.end,
    measurement.tickSize,
  )
  const color = metrics.priceChange >= 0 ? theme.upColor : theme.downColor
  const fill =
    metrics.priceChange >= 0 ? theme.upFillColor : theme.downFillColor
  const left = Math.min(start.x, end.x)
  const right = Math.max(start.x, end.x)
  const top = Math.min(start.y, end.y)
  const bottom = Math.max(start.y, end.y)

  ctx.save()
  ctx.beginPath()
  ctx.rect(geometry.plotX, 0, geometry.plotWidth, geometry.plotHeight)
  ctx.clip()
  ctx.fillStyle = fill
  ctx.fillRect(left, top, Math.max(1, right - left), Math.max(1, bottom - top))
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  ctx.setLineDash(measurement.dragging ? [4, 3] : [])
  ctx.strokeRect(
    left + 0.5,
    top + 0.5,
    Math.max(0, right - left),
    Math.max(0, bottom - top),
  )
  ctx.beginPath()
  ctx.moveTo(start.x, start.y)
  ctx.lineTo(end.x, end.y)
  ctx.stroke()
  ctx.setLineDash([])

  for (const point of [start, end]) {
    ctx.beginPath()
    ctx.arc(point.x, point.y, 3, 0, Math.PI * 2)
    ctx.fillStyle = theme.background
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.fill()
    ctx.stroke()
  }

  const label = formatMeasurementLabel(metrics)
  const maxWidth = Math.max(0, geometry.plotWidth - 8)
  const labelWidth = Math.min(ctx.measureText(label).width + 12, maxWidth)
  const labelHeight = 22
  if (labelWidth > 0 && geometry.plotHeight >= labelHeight) {
    const labelX = clamp(
      end.x + 8,
      geometry.plotX + 4,
      geometry.plotX + geometry.plotWidth - labelWidth - 4,
    )
    const labelY = clamp(
      end.y - labelHeight - 8,
      4,
      geometry.plotHeight - labelHeight - 4,
    )
    ctx.fillStyle = theme.crosshairLabelBackground
    ctx.fillRect(labelX, labelY, labelWidth, labelHeight)
    ctx.fillStyle = theme.crosshairLabelTextColor
    ctx.font = font(theme, true)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(label, labelX + 6, labelY + 15, Math.max(0, labelWidth - 12))
  }
  ctx.restore()
}
