import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import type { PriceScale } from '../scale.js'
import { drawingAnchorToPoint } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const BRUSH_SAMPLE_DISTANCE = 2
export const BRUSH_MINIMUM_STROKE_LENGTH = 8

export interface BrushPoint {
  x: number
  y: number
}

export function shouldAppendBrushPoint(
  last: BrushPoint,
  next: BrushPoint,
  minimumDistance = BRUSH_SAMPLE_DISTANCE,
): boolean {
  return (
    Number.isFinite(last.x + last.y) &&
    Number.isFinite(next.x + next.y) &&
    Number.isFinite(minimumDistance) &&
    minimumDistance >= 0 &&
    Math.hypot(next.x - last.x, next.y - last.y) >= minimumDistance
  )
}

export function brushPathLength(points: readonly BrushPoint[]): number {
  let length = 0
  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1]!
    const current = points[index]!
    if (!Number.isFinite(previous.x + previous.y + current.x + current.y))
      return Number.NaN
    length += Math.hypot(current.x - previous.x, current.y - previous.y)
  }
  return length
}

export function isBrushStrokeValid(
  points: readonly BrushPoint[],
  minimumLength = BRUSH_MINIMUM_STROKE_LENGTH,
): boolean {
  if (points.length < 2 || !Number.isFinite(minimumLength) || minimumLength < 0)
    return false
  const length = brushPathLength(points)
  return Number.isFinite(length) && length >= minimumLength
}

export function brushPathPointsFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): BrushPoint[] {
  return anchors
    .map((anchor) =>
      drawingAnchorToPoint(anchor, bars, viewport, geometry, scale),
    )
    .filter((point): point is BrushPoint => point !== null)
}
