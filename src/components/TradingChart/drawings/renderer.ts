import type { Bar, ViewportState } from '../model.js'
import { formatValue } from '../format.js'
import {
  calculatePositionMetrics,
  formatPositionLabel,
} from './positionMetrics.js'
import type { ChartGeometry } from '../renderer.js'
import { barCentreX, type PriceScale } from '../scale.js'
import type { ChartTheme } from '../theme.js'
import { formatMeasurementLabel, measureRange } from '../measurement.js'
import {
  calculateDatePriceRange,
  formatDatePriceRangeLabel,
} from './datePriceRange.js'
import {
  layoutTextAnnotation,
  TEXT_ANNOTATION_FONT,
  TEXT_ANNOTATION_LINE_HEIGHT,
  TEXT_ANNOTATION_PADDING,
} from './textAnnotation.js'
import {
  calculateFibonacciLevelPrice,
  createDefaultFibonacciLevels,
} from './fibonacci.js'
import {
  calculateFibonacciExtensionPrice,
  FIBONACCI_EXTENSION_RATIOS,
} from './fibonacciExtension.js'
import { fibonacciFanPathsFor } from './fibonacciFan.js'
import { fibonacciTimeZoneIndices } from './fibonacciTimeZones.js'
import { doubleTopBottomGeometry } from './doubleTopBottom.js'
import { elliottCorrectionWaveGeometry } from './elliottCorrectionWave.js'
import {
  elliottImpulseWaveGeometry,
  type ElliottImpulseWaveGeometry,
} from './elliottImpulseWave.js'
import { drawingAnchorToPoint } from './coordinates.js'
import { extendedLineSegment } from './extendedLine.js'
import { parallelChannelGeometry } from './parallelChannel.js'
import { pitchforkGeometry } from './pitchfork.js'
import { calculateAnchoredVwap } from './anchoredVwap.js'
import {
  barsInFixedVolumeProfileRange,
  calculateVisibleVolumeProfile,
} from '../volumeProfile.js'
import type {
  DrawingAnchor,
  DrawingObject,
  DrawingStyle,
  DrawingType,
  FibonacciLevelConfig,
  IconMarkerType,
} from './types.js'
import { isIconMarkerType } from './types.js'

export interface DrawingPreview {
  type: DrawingType
  anchors: readonly { time: number; price: number }[]
  snapped?: boolean
}

export interface DrawingRenderInput {
  bars: readonly Bar[]
  sourceBars?: readonly Bar[]
  pricePrecision?: number
  viewport: ViewportState
  geometry: ChartGeometry
  scale: PriceScale
  theme: ChartTheme
  objects: readonly DrawingObject[]
  selectedId?: string | null
  preview?: DrawingPreview | null
  hideAll?: boolean
  lockAll?: boolean
}

/** Draws user annotations above prices but below the price-axis labels. */
export function drawDrawings(
  ctx: CanvasRenderingContext2D,
  input: DrawingRenderInput,
): void {
  const { bars, viewport, geometry, scale, theme } = input
  if (!bars.length || !(geometry.plotHeight > 0)) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(geometry.plotX, 0, geometry.plotWidth, geometry.plotHeight)
  ctx.clip()
  if (!input.hideAll) {
    for (const object of input.objects) {
      if (object.hidden) continue
      const points = object.anchors
        .map((anchor) =>
          drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
        )
        .filter((point): point is { x: number; y: number } => point !== null)
      if (!points.length) continue
      if (object.type === 'text') {
        drawTextAnnotation(
          ctx,
          points[0]!,
          object.text ?? '',
          object.style,
          theme,
        )
      } else if (isIconMarkerType(object.type)) {
        drawIconMarker(ctx, object.type, points[0]!, object.style)
      } else if (object.type === 'priceRange') {
        drawPriceRange(ctx, object.anchors, points, object.style, input)
      } else if (object.type === 'datePriceRange') {
        drawDatePriceRange(ctx, object.anchors, points, object.style, input)
      } else if (object.type === 'anchoredVwap') {
        drawAnchoredVwap(ctx, object.anchors, object.style, input)
      } else if (object.type === 'fixedRangeVolumeProfile') {
        drawFixedRangeVolumeProfile(ctx, object.anchors, input)
      } else if (
        object.type === 'longPosition' ||
        object.type === 'shortPosition'
      ) {
        drawPosition(
          ctx,
          object.type,
          object.anchors,
          points,
          object.style,
          input,
        )
      } else if (object.type === 'parallelChannel') {
        drawParallelChannel(ctx, points, object.style, input)
      } else if (object.type === 'pitchfork') {
        drawPitchfork(ctx, points, object.style, geometry)
      } else if (object.type === 'headAndShouldersPattern') {
        drawHeadAndShoulders(ctx, points, object.style)
      } else if (object.type === 'doubleTopBottomPattern') {
        drawDoubleTopBottomPattern(
          ctx,
          object.anchors,
          points,
          object.style,
          geometry,
        )
      } else if (object.type === 'elliottImpulseWave') {
        drawElliottImpulseWave(ctx, points, object.style, geometry)
      } else if (object.type === 'elliottCorrectionWave') {
        drawElliottCorrectionWave(ctx, points, object.style, geometry)
      } else if (object.type === 'fibonacciTimeZones') {
        drawFibonacciTimeZones(ctx, object.anchors, object.style, input)
      } else if (object.type === 'fibonacciFan') {
        drawFibonacciFan(ctx, object.anchors, object.style, input)
      } else if (object.type === 'fibonacciExtension') {
        drawFibonacciExtension(ctx, object.anchors, object.style, input)
      } else if (object.type === 'fibonacciRetracement') {
        drawFibonacciRetracement(
          ctx,
          object.anchors,
          object.fibLevels ?? createDefaultFibonacciLevels(),
          object.style,
          input,
        )
      } else {
        drawPrimitive(ctx, object.type, points, geometry)
        ctx.strokeStyle = object.style.color
        ctx.lineWidth = object.style.lineWidth
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.setLineDash([])
        ctx.stroke()
      }
      if (input.selectedId === object.id) {
        const handles =
          object.type === 'horizontalLine'
            ? [
                {
                  x: geometry.plotX + geometry.plotWidth / 2,
                  y: points[0]!.y,
                },
              ]
            : object.type === 'verticalLine'
              ? [
                  {
                    x: points[0]!.x,
                    y: geometry.plotHeight / 2,
                  },
                ]
              : points
        for (const point of handles)
          drawHandle(ctx, point, theme, input.lockAll || object.locked)
      }
    }
  }
  if (input.preview) {
    const points = input.preview.anchors
      .map((anchor) =>
        drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
      )
      .filter((point): point is { x: number; y: number } => point !== null)
    if (points.length) {
      if (input.preview.type === 'fibonacciTimeZones') {
        drawFibonacciTimeZones(
          ctx,
          input.preview.anchors,
          { color: theme.crosshairColor, lineWidth: 1.5 },
          input,
          true,
        )
      } else if (input.preview.type === 'fibonacciRetracement') {
        drawFibonacciRetracement(
          ctx,
          input.preview.anchors,
          createDefaultFibonacciLevels(),
          { color: theme.crosshairColor, lineWidth: 1.5 },
          input,
          true,
        )
      } else if (input.preview.type === 'fibonacciFan') {
        if (input.preview.anchors.length >= 2) {
          drawFibonacciFan(
            ctx,
            input.preview.anchors,
            { color: theme.crosshairColor, lineWidth: 1.5 },
            input,
            true,
          )
        } else {
          drawPrimitive(ctx, 'fibonacciFan', points, geometry)
          ctx.strokeStyle = theme.crosshairColor
          ctx.lineWidth = 1.5
          ctx.globalAlpha = 0.8
          ctx.setLineDash([5, 3])
          ctx.stroke()
          ctx.setLineDash([])
          ctx.globalAlpha = 1
        }
      } else if (input.preview.type === 'fibonacciExtension') {
        if (input.preview.anchors.length === 3) {
          drawFibonacciExtension(
            ctx,
            input.preview.anchors,
            { color: theme.crosshairColor, lineWidth: 1.5 },
            input,
            true,
          )
        } else {
          drawPrimitive(ctx, 'trendLine', points, geometry)
          ctx.strokeStyle = theme.crosshairColor
          ctx.lineWidth = 1.5
          ctx.globalAlpha = 0.8
          ctx.setLineDash([5, 3])
          ctx.stroke()
          ctx.setLineDash([])
          ctx.globalAlpha = 1
        }
      } else if (
        input.preview.type === 'longPosition' ||
        input.preview.type === 'shortPosition'
      ) {
        drawPosition(
          ctx,
          input.preview.type,
          input.preview.anchors,
          points,
          { color: theme.crosshairColor, lineWidth: 1.5 },
          input,
          true,
        )
      } else if (input.preview.type === 'parallelChannel') {
        if (points.length === 3) {
          drawParallelChannel(
            ctx,
            points,
            { color: theme.crosshairColor, lineWidth: 1.5 },
            input,
            true,
          )
        } else {
          drawPrimitive(ctx, 'trendLine', points, geometry)
          ctx.strokeStyle = theme.crosshairColor
          ctx.lineWidth = 1.5
          ctx.globalAlpha = 0.8
          ctx.setLineDash([5, 3])
          ctx.stroke()
          ctx.setLineDash([])
          ctx.globalAlpha = 1
        }
      } else if (input.preview.type === 'headAndShouldersPattern') {
        drawHeadAndShoulders(
          ctx,
          points,
          { color: theme.crosshairColor, lineWidth: 1.5 },
          true,
        )
      } else if (input.preview.type === 'doubleTopBottomPattern') {
        drawDoubleTopBottomPattern(
          ctx,
          input.preview.anchors,
          points,
          { color: theme.crosshairColor, lineWidth: 1.5 },
          geometry,
          true,
        )
      } else if (input.preview.type === 'elliottImpulseWave') {
        drawElliottImpulseWave(
          ctx,
          points,
          { color: theme.crosshairColor, lineWidth: 1.5 },
          geometry,
          true,
        )
      } else if (input.preview.type === 'elliottCorrectionWave') {
        drawElliottCorrectionWave(
          ctx,
          points,
          { color: theme.crosshairColor, lineWidth: 1.5 },
          geometry,
          true,
        )
      } else if (input.preview.type === 'pitchfork') {
        if (points.length === 3)
          drawPitchfork(
            ctx,
            points,
            { color: theme.crosshairColor, lineWidth: 1.5 },
            geometry,
            true,
          )
        else {
          drawPrimitive(ctx, 'trendLine', points, geometry)
          ctx.strokeStyle = theme.crosshairColor
          ctx.lineWidth = 1.5
          ctx.globalAlpha = 0.8
          ctx.setLineDash([5, 3])
          ctx.stroke()
          ctx.setLineDash([])
          ctx.globalAlpha = 1
        }
      } else {
        drawPrimitive(ctx, input.preview.type, points, geometry)
        ctx.strokeStyle = theme.crosshairColor
        ctx.lineWidth = 1.5
        ctx.globalAlpha = 0.8
        ctx.setLineDash([5, 3])
        ctx.stroke()
        ctx.setLineDash([])
        ctx.globalAlpha = 1
      }
      if (input.preview.snapped) {
        const point = points[points.length - 1]!
        ctx.save()
        ctx.beginPath()
        ctx.arc(point.x, point.y, 4, 0, Math.PI * 2)
        ctx.fillStyle = theme.crosshairLabelBackground
        ctx.strokeStyle = theme.crosshairLabelTextColor
        ctx.lineWidth = 1.5
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
    }
  }
  ctx.restore()
}

function drawFixedRangeVolumeProfile(
  ctx: CanvasRenderingContext2D,
  anchors: readonly DrawingAnchor[],
  input: DrawingRenderInput,
): void {
  if (anchors.length !== 2) return
  const startTime = Math.min(anchors[0]!.time, anchors[1]!.time)
  const endTime = Math.max(anchors[0]!.time, anchors[1]!.time)
  const bars = barsInFixedVolumeProfileRange(
    input.sourceBars ?? input.bars,
    startTime,
    endTime,
  )
  const profile = calculateVisibleVolumeProfile(bars, 24, 70)
  if (!profile) return
  const start = drawingAnchorToPoint(
    { time: startTime, price: anchors[0]!.price },
    input.bars,
    input.viewport,
    input.geometry,
    input.scale,
  )
  const end = drawingAnchorToPoint(
    { time: endTime, price: anchors[1]!.price },
    input.bars,
    input.viewport,
    input.geometry,
    input.scale,
  )
  if (!start || !end) return
  const right = end.x
  const leftBound = Math.max(start.x, right - input.geometry.plotWidth * 0.3)
  const maxVolume = Math.max(...profile.rows.map((row) => row.totalVolume))
  if (!(maxVolume > 0)) return
  for (const row of profile.rows) {
    if (row.totalVolume <= 0) continue
    const totalWidth =
      (row.totalVolume / maxVolume) * input.geometry.plotWidth * 0.3
    const visibleWidth = Math.max(0, Math.min(totalWidth, right - leftBound))
    if (visibleWidth <= 0) continue
    const upWidth = visibleWidth * (row.upVolume / row.totalVolume)
    const top = Math.min(input.scale.toY(row.high), input.scale.toY(row.low))
    const bottom = Math.max(input.scale.toY(row.high), input.scale.toY(row.low))
    const height = Math.max(1, bottom - top)
    const left = right - visibleWidth
    if (upWidth > 0) {
      ctx.fillStyle = input.theme.volumeUpColor
      ctx.fillRect(left, top, upWidth, height)
    }
    if (visibleWidth - upWidth > 0) {
      ctx.fillStyle = input.theme.volumeDownColor
      ctx.fillRect(left + upWidth, top, visibleWidth - upWidth, height)
    }
    if (row.index === profile.pocIndex) {
      ctx.strokeStyle = input.theme.axisMajorColor
      ctx.lineWidth = 1.5
      ctx.strokeRect(left, top, visibleWidth, height)
    }
  }
  ctx.save()
  ctx.strokeStyle = input.theme.axisMajorColor
  ctx.setLineDash([3, 3])
  for (const price of [
    profile.rows[profile.valueAreaLowIndex]!.low,
    profile.rows[profile.valueAreaHighIndex]!.high,
  ]) {
    const y = Math.round(input.scale.toY(price)) + 0.5
    ctx.beginPath()
    ctx.moveTo(leftBound, y)
    ctx.lineTo(right, y)
    ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.restore()
}

function drawHeadAndShoulders(
  ctx: CanvasRenderingContext2D,
  points: readonly { x: number; y: number }[],
  style: DrawingStyle,
  preview = false,
): void {
  if (!points.length) return
  ctx.save()
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.globalAlpha = preview ? 0.8 : 1
  ctx.setLineDash(preview ? [5, 3] : [])
  ctx.beginPath()
  ctx.moveTo(points[0]!.x, points[0]!.y)
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y)
  ctx.stroke()
  if (points.length >= 4) {
    ctx.beginPath()
    ctx.moveTo(points[1]!.x, points[1]!.y)
    ctx.lineTo(points[3]!.x, points[3]!.y)
    ctx.setLineDash([4, 3])
    ctx.stroke()
  }
  ctx.restore()
}

function drawDoubleTopBottomPattern(
  ctx: CanvasRenderingContext2D,
  anchors: readonly DrawingAnchor[],
  points: readonly { x: number; y: number }[],
  style: DrawingStyle,
  geometry: ChartGeometry,
  preview = false,
): void {
  const pattern = doubleTopBottomGeometry(
    anchors,
    points,
    geometry.plotX + geometry.plotWidth,
  )
  if (!pattern.outline.length) return
  ctx.save()
  ctx.strokeStyle = style.color
  ctx.fillStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.globalAlpha = preview ? 0.8 : 1
  ctx.setLineDash(preview ? [5, 3] : [])
  for (const [start, end] of pattern.outline) {
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
  }
  if (pattern.neckline) {
    ctx.beginPath()
    ctx.moveTo(pattern.neckline[0].x, pattern.neckline[0].y)
    ctx.lineTo(pattern.neckline[1].x, pattern.neckline[1].y)
    ctx.setLineDash([4, 3])
    ctx.stroke()
  }
  if (pattern.kind && pattern.neckline) {
    const label = pattern.kind === 'doubleTop' ? 'Double Top' : 'Double Bottom'
    ctx.setLineDash([])
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    const labelX = Math.max(
      geometry.plotX + 4,
      pattern.neckline[1].x - ctx.measureText(label).width - 4,
    )
    const labelY = Math.max(
      2,
      Math.min(
        geometry.plotHeight - 14,
        pattern.neckline[0].y + (pattern.kind === 'doubleTop' ? -14 : 4),
      ),
    )
    ctx.fillText(label, labelX, labelY)
  }
  ctx.restore()
}

function drawElliottImpulseWave(
  ctx: CanvasRenderingContext2D,
  points: readonly { x: number; y: number }[],
  style: DrawingStyle,
  geometry: ChartGeometry,
  preview = false,
): void {
  drawLabeledWave(
    ctx,
    elliottImpulseWaveGeometry(points),
    style,
    geometry,
    preview,
  )
}

function drawElliottCorrectionWave(
  ctx: CanvasRenderingContext2D,
  points: readonly { x: number; y: number }[],
  style: DrawingStyle,
  geometry: ChartGeometry,
  preview = false,
): void {
  drawLabeledWave(
    ctx,
    elliottCorrectionWaveGeometry(points),
    style,
    geometry,
    preview,
  )
}

function drawLabeledWave(
  ctx: CanvasRenderingContext2D,
  wave: ElliottImpulseWaveGeometry,
  style: DrawingStyle,
  geometry: ChartGeometry,
  preview: boolean,
): void {
  if (!wave.segments.length) return
  const right = geometry.plotX + geometry.plotWidth
  ctx.save()
  ctx.strokeStyle = style.color
  ctx.fillStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.globalAlpha = preview ? 0.8 : 1
  ctx.setLineDash(preview ? [5, 3] : [])
  for (const [start, end] of wave.segments) {
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  for (const label of wave.labels) {
    const x = Math.max(geometry.plotX + 2, Math.min(right - 8, label.x))
    const y = Math.max(6, Math.min(geometry.plotHeight - 6, label.y))
    ctx.fillText(label.text, x, y)
  }
  ctx.restore()
}

function drawPitchfork(
  ctx: CanvasRenderingContext2D,
  points: readonly { x: number; y: number }[],
  style: DrawingStyle,
  geometry: ChartGeometry,
  preview = false,
): void {
  const fork = pitchforkGeometry(points, geometry)
  if (!fork) return
  ctx.save()
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.lineCap = 'round'
  ctx.setLineDash(preview ? [5, 3] : [])
  ctx.globalAlpha = preview ? 0.8 : 1
  for (const segment of [fork.median, fork.upper, fork.lower]) {
    if (!segment) continue
    ctx.beginPath()
    ctx.moveTo(segment[0].x, segment[0].y)
    ctx.lineTo(segment[1].x, segment[1].y)
    ctx.stroke()
  }
  ctx.restore()
}

function drawTextAnnotation(
  ctx: CanvasRenderingContext2D,
  origin: { x: number; y: number },
  text: string,
  style: DrawingStyle,
  theme: ChartTheme,
): void {
  const layout = layoutTextAnnotation(text)
  ctx.save()
  ctx.fillStyle = theme.background
  ctx.globalAlpha = 0.96
  ctx.fillRect(origin.x, origin.y, layout.width, layout.height)
  ctx.globalAlpha = 1
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.strokeRect(origin.x, origin.y, layout.width, layout.height)
  ctx.font = TEXT_ANNOTATION_FONT
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = style.color
  layout.lines.forEach((line, index) =>
    ctx.fillText(
      line,
      origin.x + TEXT_ANNOTATION_PADDING,
      origin.y + TEXT_ANNOTATION_PADDING + index * TEXT_ANNOTATION_LINE_HEIGHT,
      layout.width - TEXT_ANNOTATION_PADDING * 2,
    ),
  )
  ctx.restore()
}

function drawIconMarker(
  ctx: CanvasRenderingContext2D,
  type: IconMarkerType,
  point: { x: number; y: number },
  style: DrawingStyle,
): void {
  const { x, y } = point
  ctx.save()
  ctx.fillStyle = style.color
  ctx.strokeStyle = style.color
  ctx.lineWidth = Math.max(1.5, style.lineWidth)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (type === 'starMarker') {
    ctx.beginPath()
    for (let index = 0; index < 10; index++) {
      const angle = -Math.PI / 2 + (index * Math.PI) / 5
      const radius = index % 2 === 0 ? 8 : 3.5
      const xPoint = x + Math.cos(angle) * radius
      const yPoint = y + Math.sin(angle) * radius
      if (index === 0) ctx.moveTo(xPoint, yPoint)
      else ctx.lineTo(xPoint, yPoint)
    }
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else if (type === 'flagMarker') {
    ctx.beginPath()
    ctx.moveTo(x - 5, y + 8)
    ctx.lineTo(x - 5, y - 8)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x - 4, y - 7)
    ctx.lineTo(x + 8, y - 5)
    ctx.lineTo(x - 4, y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else if (type === 'circleMarker') {
    ctx.beginPath()
    ctx.arc(x, y, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.moveTo(x, y + 8)
    ctx.lineTo(x, y - 4)
    ctx.moveTo(x - 6, y + 2)
    ctx.lineTo(x, y - 4)
    ctx.lineTo(x + 6, y + 2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawPriceRange(
  ctx: CanvasRenderingContext2D,
  anchors: readonly DrawingAnchor[],
  points: readonly { x: number; y: number }[],
  style: DrawingStyle,
  input: DrawingRenderInput,
): void {
  const first = points[0]
  const second = points[1]
  const firstAnchor = anchors[0]
  const secondAnchor = anchors[1]
  if (!first || !second || !firstAnchor || !secondAnchor) return

  const left = Math.min(first.x, second.x)
  const right = Math.max(first.x, second.x)
  const top = Math.min(first.y, second.y)
  const bottom = Math.max(first.y, second.y)
  const metrics = measureRange(input.bars, firstAnchor, secondAnchor)
  const label = formatMeasurementLabel(metrics)
  const movementColor =
    metrics.priceChange >= 0 ? input.theme.upColor : input.theme.downColor

  ctx.save()
  ctx.beginPath()
  ctx.rect(left, top, right - left, bottom - top)
  ctx.fillStyle = movementColor
  ctx.globalAlpha = 0.12
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.setLineDash([])
  ctx.stroke()

  ctx.font = '11px sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  const labelWidth = Math.min(
    ctx.measureText(label).width + 8,
    input.geometry.plotX + input.geometry.plotWidth - left,
  )
  const labelX = Math.max(input.geometry.plotX, left)
  const labelY = bottom - top >= 18 ? top + 2 : Math.max(0, top - 18)
  ctx.fillStyle = input.theme.crosshairLabelBackground
  ctx.fillRect(labelX, labelY, Math.max(1, labelWidth), 16)
  ctx.fillStyle = input.theme.crosshairLabelTextColor
  ctx.fillText(label, labelX + 4, labelY + 2, Math.max(1, labelWidth - 8))
  ctx.restore()
}

function drawDatePriceRange(
  ctx: CanvasRenderingContext2D,
  anchors: readonly DrawingAnchor[],
  points: readonly { x: number; y: number }[],
  style: DrawingStyle,
  input: DrawingRenderInput,
): void {
  const first = points[0]
  const second = points[1]
  const firstAnchor = anchors[0]
  const secondAnchor = anchors[1]
  if (!first || !second || !firstAnchor || !secondAnchor) return
  const left = Math.min(first.x, second.x)
  const right = Math.max(first.x, second.x)
  const top = Math.min(first.y, second.y)
  const bottom = Math.max(first.y, second.y)
  const metrics = calculateDatePriceRange(input.bars, firstAnchor, secondAnchor)
  const label = formatDatePriceRangeLabel(metrics, input.pricePrecision)

  ctx.save()
  ctx.beginPath()
  ctx.rect(left, top, right - left, bottom - top)
  ctx.fillStyle = input.theme.crosshairColor
  ctx.globalAlpha = 0.08
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.setLineDash([])
  ctx.stroke()

  ctx.font = '11px sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  const maxWidth = Math.max(
    1,
    input.geometry.plotX + input.geometry.plotWidth - left,
  )
  const labelWidth = Math.min(ctx.measureText(label).width + 8, maxWidth)
  const labelY = bottom - top >= 18 ? top + 2 : Math.max(0, top - 18)
  ctx.fillStyle = input.theme.crosshairLabelBackground
  ctx.fillRect(left, labelY, labelWidth, 16)
  ctx.fillStyle = input.theme.crosshairLabelTextColor
  ctx.fillText(label, left + 4, labelY + 2, Math.max(1, labelWidth - 8))
  ctx.restore()
}

function drawAnchoredVwap(
  ctx: CanvasRenderingContext2D,
  anchors: readonly DrawingAnchor[],
  style: DrawingStyle,
  input: DrawingRenderInput,
): void {
  const anchor = anchors[0]
  if (!anchor) return
  const curve = calculateAnchoredVwap(input.bars, anchor.time)
  const visible = curve
    .map((item) => ({
      item,
      point: drawingAnchorToPoint(
        { time: item.time, price: item.value },
        input.bars,
        input.viewport,
        input.geometry,
        input.scale,
      ),
    }))
    .filter(
      (
        entry,
      ): entry is {
        item: (typeof curve)[number]
        point: { x: number; y: number }
      } =>
        entry.point !== null &&
        entry.point.x >= input.geometry.plotX &&
        entry.point.x <= input.geometry.plotX + input.geometry.plotWidth &&
        Number.isFinite(entry.point.y),
    )
  if (!visible.length) return

  ctx.save()
  ctx.beginPath()
  const first = drawingAnchorToPoint(
    { time: curve[0]!.time, price: curve[0]!.value },
    input.bars,
    input.viewport,
    input.geometry,
    input.scale,
  )
  if (!first) {
    ctx.restore()
    return
  }
  ctx.moveTo(first.x, first.y)
  for (const entry of visible) ctx.lineTo(entry.point.x, entry.point.y)
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash([])
  ctx.stroke()

  const latest = visible.at(-1)!
  const label = `AVWAP ${formatValue(latest.item.value, input.pricePrecision)}`
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'bottom'
  const labelWidth = ctx.measureText(label).width + 8
  const labelX = Math.min(
    latest.point.x + 4,
    input.geometry.plotX + input.geometry.plotWidth - labelWidth,
  )
  const labelY = latest.point.y - 4
  ctx.fillStyle = input.theme.crosshairLabelBackground
  ctx.fillRect(labelX, labelY - 14, labelWidth, 16)
  ctx.fillStyle = input.theme.crosshairLabelTextColor
  ctx.fillText(label, labelX + 4, labelY)
  ctx.restore()
}

function drawPosition(
  ctx: CanvasRenderingContext2D,
  type: 'longPosition' | 'shortPosition',
  anchors: readonly DrawingAnchor[],
  points: readonly { x: number; y: number }[],
  style: DrawingStyle,
  input: DrawingRenderInput,
  preview = false,
): void {
  const entry = anchors[0]
  const stop = anchors[1]
  const entryPoint = points[0]
  const stopPoint = points[1]
  if (!entry || !stop || !entryPoint || !stopPoint) return
  const direction = type === 'longPosition' ? 'long' : 'short'
  const metrics = calculatePositionMetrics(
    direction,
    entry.price,
    stop.price,
    input.scale.mode,
  )
  if (!metrics) return
  const targetPoint = drawingAnchorToPoint(
    { time: stop.time, price: metrics.targetPrice },
    input.bars,
    input.viewport,
    input.geometry,
    input.scale,
  )
  if (!targetPoint) return

  const left = Math.min(entryPoint.x, stopPoint.x)
  const right = Math.max(entryPoint.x, stopPoint.x)
  if (!(right > left)) return
  const rewardColor = preview ? input.theme.crosshairColor : input.theme.upColor
  const riskColor = preview ? input.theme.crosshairColor : input.theme.downColor
  const zone = (fromY: number, toY: number, color: string, alpha: number) => {
    const top = Math.min(fromY, toY)
    const height = Math.abs(toY - fromY)
    if (!(height > 0)) return
    ctx.fillStyle = color
    ctx.globalAlpha = alpha
    ctx.fillRect(left, top, right - left, height)
  }

  ctx.save()
  zone(entryPoint.y, targetPoint.y, rewardColor, preview ? 0.1 : 0.14)
  zone(entryPoint.y, stopPoint.y, riskColor, preview ? 0.1 : 0.14)
  ctx.globalAlpha = 1
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.setLineDash(preview ? [5, 3] : [])
  for (const point of [entryPoint, stopPoint, targetPoint]) {
    ctx.beginPath()
    ctx.moveTo(left, point.y)
    ctx.lineTo(right, point.y)
    ctx.stroke()
  }

  const label = `${direction === 'long' ? 'Long' : 'Short'} · ${formatPositionLabel(metrics, input.pricePrecision)}`
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  const maxWidth = Math.max(
    1,
    input.geometry.plotX + input.geometry.plotWidth - left,
  )
  const labelWidth = Math.min(ctx.measureText(label).width + 8, maxWidth)
  const labelY = Math.max(
    0,
    Math.min(entryPoint.y, targetPoint.y, stopPoint.y) + 2,
  )
  ctx.fillStyle = input.theme.crosshairLabelBackground
  ctx.globalAlpha = 0.96
  ctx.fillRect(left, labelY, labelWidth, 16)
  ctx.globalAlpha = 1
  ctx.fillStyle = input.theme.crosshairLabelTextColor
  ctx.fillText(label, left + 4, labelY + 2, Math.max(1, labelWidth - 8))
  ctx.setLineDash([])
  ctx.restore()
}

function drawParallelChannel(
  ctx: CanvasRenderingContext2D,
  points: readonly { x: number; y: number }[],
  style: DrawingStyle,
  input: DrawingRenderInput,
  preview = false,
): void {
  const channel = parallelChannelGeometry(points)
  if (!channel) return
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(channel.band[0].x, channel.band[0].y)
  for (const point of channel.band.slice(1)) ctx.lineTo(point.x, point.y)
  ctx.closePath()
  ctx.fillStyle = preview ? input.theme.crosshairColor : style.color
  ctx.globalAlpha = preview ? 0.06 : 0.1
  ctx.fill()

  ctx.globalAlpha = preview ? 0.8 : 1
  ctx.strokeStyle = preview ? input.theme.crosshairColor : style.color
  ctx.lineWidth = style.lineWidth
  ctx.setLineDash(preview ? [5, 3] : [])
  for (const [first, second] of [channel.baseline, channel.outer]) {
    ctx.beginPath()
    ctx.moveTo(first.x, first.y)
    ctx.lineTo(second.x, second.y)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(channel.center[0].x, channel.center[0].y)
  ctx.lineTo(channel.center[1].x, channel.center[1].y)
  ctx.setLineDash(preview ? [3, 2] : [4, 3])
  ctx.stroke()
  ctx.setLineDash([])
  ctx.restore()
}

function drawFibonacciExtension(
  ctx: CanvasRenderingContext2D,
  anchors: readonly DrawingAnchor[],
  style: DrawingStyle,
  input: DrawingRenderInput,
  preview = false,
): void {
  const impulseStart = anchors[0]
  const impulseEnd = anchors[1]
  const pullback = anchors[2]
  if (!impulseStart || !impulseEnd || !pullback) return
  const pullbackPoint = drawingAnchorToPoint(
    pullback,
    input.bars,
    input.viewport,
    input.geometry,
    input.scale,
  )
  if (!pullbackPoint) return
  const right = input.geometry.plotX + input.geometry.plotWidth

  ctx.save()
  ctx.lineWidth = style.lineWidth
  ctx.strokeStyle = preview ? input.theme.crosshairColor : style.color
  ctx.fillStyle = preview ? input.theme.crosshairColor : style.color
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  for (const ratio of FIBONACCI_EXTENSION_RATIOS) {
    const price = calculateFibonacciExtensionPrice(
      impulseStart.price,
      impulseEnd.price,
      pullback.price,
      ratio,
      input.scale.mode,
    )
    if (price === null) continue
    const targetPoint = drawingAnchorToPoint(
      { time: pullback.time, price },
      input.bars,
      input.viewport,
      input.geometry,
      input.scale,
    )
    if (!targetPoint) continue
    ctx.beginPath()
    ctx.moveTo(targetPoint.x, targetPoint.y)
    ctx.lineTo(right, targetPoint.y)
    ctx.globalAlpha = preview ? 0.8 : 1
    ctx.setLineDash(preview ? [5, 3] : [])
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillText(
      `${formatValue(ratio * 100)}% ${formatValue(price, input.pricePrecision)}`,
      right - 4,
      targetPoint.y - 2,
    )
  }
  ctx.setLineDash([])
  ctx.restore()
}

function drawFibonacciFan(
  ctx: CanvasRenderingContext2D,
  anchors: readonly DrawingAnchor[],
  style: DrawingStyle,
  input: DrawingRenderInput,
  preview = false,
): void {
  const { geometry, bars, viewport, scale, theme } = input
  const paths = fibonacciFanPathsFor(anchors, bars, viewport, geometry, scale)
  if (!paths.length) return
  ctx.save()
  ctx.lineWidth = style.lineWidth
  ctx.lineCap = 'round'
  ctx.strokeStyle = preview ? theme.crosshairColor : style.color
  ctx.fillStyle = preview ? theme.crosshairColor : style.color
  ctx.font = '11px sans-serif'
  ctx.textBaseline = 'bottom'
  ctx.globalAlpha = preview ? 0.8 : 1
  ctx.setLineDash(preview ? [5, 3] : [])
  for (const path of paths) {
    const [start, end] = path.segment
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
    const rightward = end.x >= start.x
    const edgeX = rightward
      ? geometry.plotX + geometry.plotWidth - 4
      : geometry.plotX + 4
    ctx.textAlign = rightward ? 'right' : 'left'
    ctx.fillText(
      `${formatValue(path.ratio * 100)}% ${formatValue(path.price, input.pricePrecision)}`,
      edgeX,
      end.y - 2,
    )
  }
  ctx.restore()
}

function drawFibonacciTimeZones(
  ctx: CanvasRenderingContext2D,
  anchors: readonly DrawingAnchor[],
  style: DrawingStyle,
  input: DrawingRenderInput,
  preview = false,
): void {
  const { bars, viewport, geometry, theme } = input
  if (bars.length < 2) return
  const zones = fibonacciTimeZoneIndices(anchors, bars)
  if (!zones.length) return
  const right = geometry.plotX + geometry.plotWidth
  ctx.save()
  ctx.strokeStyle = preview ? theme.crosshairColor : style.color
  ctx.fillStyle = preview ? theme.crosshairColor : style.color
  ctx.lineWidth = style.lineWidth
  ctx.globalAlpha = preview ? 0.8 : 1
  ctx.setLineDash(preview ? [5, 3] : [])
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  for (const zone of zones) {
    const x =
      geometry.plotX +
      barCentreX(zone.index, bars.length - 1, viewport, geometry.plotWidth)
    if (!Number.isFinite(x) || x < geometry.plotX || x > right) continue
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, geometry.plotHeight)
    ctx.stroke()
    ctx.fillText(String(zone.ratio), Math.min(x + 4, right - 4), 2)
  }
  ctx.restore()
}

function drawFibonacciRetracement(
  ctx: CanvasRenderingContext2D,
  anchors: readonly DrawingAnchor[],
  levels: readonly FibonacciLevelConfig[],
  style: DrawingStyle,
  input: DrawingRenderInput,
  preview = false,
): void {
  const first = anchors[0]
  const second = anchors[1]
  if (!first || !second || !levels.length) return
  const { bars, viewport, geometry, scale, theme } = input
  const firstPoint = drawingAnchorToPoint(
    first,
    bars,
    viewport,
    geometry,
    scale,
  )
  const secondPoint = drawingAnchorToPoint(
    second,
    bars,
    viewport,
    geometry,
    scale,
  )
  if (!firstPoint || !secondPoint) return
  const left = Math.min(firstPoint.x, secondPoint.x)
  const right = Math.max(firstPoint.x, secondPoint.x)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = style.lineWidth
  ctx.globalAlpha = preview ? 0.8 : 1
  ctx.setLineDash(preview ? [5, 3] : [])
  for (const level of levels) {
    if (!level.visible) continue
    const price = calculateFibonacciLevelPrice(
      first.price,
      second.price,
      level.coefficient,
      scale.mode,
    )
    if (price === null) continue
    const point = drawingAnchorToPoint(
      { time: first.time, price },
      bars,
      viewport,
      geometry,
      scale,
    )
    if (!point) continue
    const color = preview ? theme.crosshairColor : (level.color ?? style.color)
    ctx.beginPath()
    ctx.moveTo(left, point.y)
    ctx.lineTo(right, point.y)
    ctx.strokeStyle = color
    ctx.stroke()

    const label = `${level.label.trim() ? `${level.label.trim()} ` : ''}${formatValue(level.coefficient * 100)}% ${formatValue(price, input.pricePrecision)}`
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.fillStyle = color
    ctx.fillText(
      label,
      Math.min(right - 4, geometry.plotX + geometry.plotWidth - 4),
      point.y - 2,
    )
  }
  ctx.restore()
}

function drawPrimitive(
  ctx: CanvasRenderingContext2D,
  type: DrawingType,
  points: readonly { x: number; y: number }[],
  geometry: ChartGeometry,
): void {
  if (!points.length) return
  const first = points[0]!
  ctx.beginPath()
  if (type === 'horizontalLine') {
    ctx.moveTo(geometry.plotX, first.y)
    ctx.lineTo(geometry.plotX + geometry.plotWidth, first.y)
    return
  }
  if (type === 'horizontalRay') {
    ctx.moveTo(first.x, first.y)
    ctx.lineTo(geometry.plotX + geometry.plotWidth, first.y)
    return
  }
  if (type === 'verticalLine') {
    ctx.moveTo(first.x, 0)
    ctx.lineTo(first.x, geometry.plotHeight)
    return
  }
  if (type === 'crossLine') {
    ctx.moveTo(geometry.plotX, first.y)
    ctx.lineTo(geometry.plotX + geometry.plotWidth, first.y)
    ctx.moveTo(first.x, 0)
    ctx.lineTo(first.x, geometry.plotHeight)
    return
  }
  if (points.length < 2) {
    ctx.moveTo(first.x, first.y)
    ctx.lineTo(first.x + 0.01, first.y + 0.01)
    return
  }
  const second = points[1]!
  if (type === 'trianglePattern') {
    ctx.moveTo(first.x, first.y)
    for (const point of points.slice(1)) ctx.lineTo(point.x, point.y)
    if (points.length === 3) ctx.closePath()
    return
  }
  if (
    type === 'rectangle' ||
    type === 'priceRange' ||
    type === 'datePriceRange'
  ) {
    ctx.rect(
      Math.min(first.x, second.x),
      Math.min(first.y, second.y),
      Math.abs(second.x - first.x),
      Math.abs(second.y - first.y),
    )
    return
  }
  if (type === 'ellipse') {
    const radiusX = Math.abs(second.x - first.x) / 2
    const radiusY = Math.abs(second.y - first.y) / 2
    if (radiusX > 0 && radiusY > 0)
      ctx.ellipse(
        (first.x + second.x) / 2,
        (first.y + second.y) / 2,
        radiusX,
        radiusY,
        0,
        0,
        Math.PI * 2,
      )
    return
  }
  if (type === 'extendedLine') {
    const segment = extendedLineSegment(first, second, geometry)
    if (!segment) return
    ctx.moveTo(segment[0].x, segment[0].y)
    ctx.lineTo(segment[1].x, segment[1].y)
    return
  }
  ctx.moveTo(first.x, first.y)
  if (type === 'ray') {
    const right = geometry.plotX + geometry.plotWidth
    const deltaX = second.x - first.x
    const endY =
      Math.abs(deltaX) < 1e-9
        ? second.y
        : first.y + ((right - first.x) / deltaX) * (second.y - first.y)
    ctx.lineTo(right, endY)
    return
  }
  ctx.lineTo(second.x, second.y)
}

function drawHandle(
  ctx: CanvasRenderingContext2D,
  point: { x: number; y: number },
  theme: ChartTheme,
  disabled: boolean,
): void {
  const size = 6
  ctx.save()
  ctx.fillStyle = theme.background
  ctx.strokeStyle = disabled ? theme.axisMinorColor : theme.crosshairColor
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.rect(point.x - size / 2, point.y - size / 2, size, size)
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}
