import type { Bar, ViewportState } from '../model.js'
import { formatValue } from '../format.js'
import type { ChartGeometry } from '../renderer.js'
import type { PriceScale } from '../scale.js'
import type { ChartTheme } from '../theme.js'
import { formatMeasurementLabel, measureRange } from '../measurement.js'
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
import { drawingAnchorToPoint } from './coordinates.js'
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
      if (input.preview.type === 'fibonacciRetracement') {
        drawFibonacciRetracement(
          ctx,
          input.preview.anchors,
          createDefaultFibonacciLevels(),
          { color: theme.crosshairColor, lineWidth: 1.5 },
          input,
          true,
        )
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

    const label = `${level.label.trim() ? `${level.label.trim()} ` : ''}${formatValue(level.coefficient * 100)}% ${formatValue(price)}`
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
  if (points.length < 2) {
    ctx.moveTo(first.x, first.y)
    ctx.lineTo(first.x + 0.01, first.y + 0.01)
    return
  }
  const second = points[1]!
  if (type === 'rectangle' || type === 'priceRange') {
    ctx.rect(
      Math.min(first.x, second.x),
      Math.min(first.y, second.y),
      Math.abs(second.x - first.x),
      Math.abs(second.y - first.y),
    )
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
