import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import { barCentreX, type PriceScale } from '../scale.js'
import { drawingIndexAtTime } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const FIBONACCI_CIRCLES_RATIOS = [
  0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236, 4.618,
] as const

const CIRCLE_SEGMENTS = 96

export interface FibonacciCirclePoint {
  x: number
  y: number
}

export interface FibonacciCirclePath {
  ratio: (typeof FIBONACCI_CIRCLES_RATIOS)[number]
  radius: number
  intersection: FibonacciCirclePoint
  price: number
  points: FibonacciCirclePoint[]
}

export interface FibonacciCirclesGeometry {
  baseline: [FibonacciCirclePoint, FibonacciCirclePoint]
  circles: FibonacciCirclePath[]
}

export function fibonacciCirclesGeometryFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): FibonacciCirclesGeometry | null {
  const center = anchors[0]
  const radiusReference = anchors[1]
  if (!center || !radiusReference || !bars.length || !(geometry.plotWidth > 0))
    return null
  if (
    !Number.isFinite(center.time) ||
    !Number.isFinite(radiusReference.time) ||
    !Number.isFinite(center.price) ||
    !Number.isFinite(radiusReference.price) ||
    (scale.mode === 'log' && (center.price <= 0 || radiusReference.price <= 0))
  )
    return null

  const centerIndex = drawingIndexAtTime(bars, center.time)
  const referenceIndex = drawingIndexAtTime(bars, radiusReference.time)
  if (centerIndex === null || referenceIndex === null) return null
  const lastIndex = bars.length - 1
  const centerPoint = {
    x:
      geometry.plotX +
      barCentreX(centerIndex, lastIndex, viewport, geometry.plotWidth),
    y: scale.toY(center.price),
  }
  const referencePoint = {
    x:
      geometry.plotX +
      barCentreX(referenceIndex, lastIndex, viewport, geometry.plotWidth),
    y: scale.toY(radiusReference.price),
  }
  const deltaX = referencePoint.x - centerPoint.x
  const deltaY = referencePoint.y - centerPoint.y
  const baseRadius = Math.hypot(deltaX, deltaY)
  if (
    !Number.isFinite(baseRadius) ||
    !(baseRadius > 1e-6) ||
    !Number.isFinite(centerPoint.x + centerPoint.y) ||
    !Number.isFinite(referencePoint.x + referencePoint.y)
  )
    return null

  const circles: FibonacciCirclePath[] = []
  for (const ratio of FIBONACCI_CIRCLES_RATIOS) {
    const radius = baseRadius * ratio
    const points = Array.from({ length: CIRCLE_SEGMENTS + 1 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / CIRCLE_SEGMENTS
      return {
        x: centerPoint.x + radius * Math.cos(angle),
        y: centerPoint.y + radius * Math.sin(angle),
      }
    })
    const intersection = {
      x: centerPoint.x + deltaX * ratio,
      y: centerPoint.y + deltaY * ratio,
    }
    const price = scale.fromY(intersection.y)
    if (
      !points.every((point) => Number.isFinite(point.x + point.y)) ||
      !Number.isFinite(price) ||
      (scale.mode === 'log' && price <= 0)
    )
      continue
    circles.push({ ratio, radius, intersection, price, points })
  }
  return { baseline: [centerPoint, referencePoint], circles }
}
