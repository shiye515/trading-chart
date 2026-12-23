import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import { barCentreX, type PriceScale } from '../scale.js'
import { drawingIndexAtTime } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const FIBONACCI_SPIRAL_TURNS = 4
export const FIBONACCI_SPIRAL_SAMPLES_PER_TURN = 48
export const FIBONACCI_SPIRAL_GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2

export interface FibonacciSpiralPoint {
  x: number
  y: number
}

export interface FibonacciSpiralGeometry {
  center: FibonacciSpiralPoint
  initialPoint: FibonacciSpiralPoint
  points: FibonacciSpiralPoint[]
}

export function fibonacciSpiralGeometryFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): FibonacciSpiralGeometry | null {
  const centerAnchor = anchors[0]
  const initialAnchor = anchors[1]
  if (
    !centerAnchor ||
    !initialAnchor ||
    !bars.length ||
    !(geometry.plotWidth > 0)
  )
    return null
  if (
    !Number.isFinite(centerAnchor.time) ||
    !Number.isFinite(initialAnchor.time) ||
    !Number.isFinite(centerAnchor.price) ||
    !Number.isFinite(initialAnchor.price) ||
    (scale.mode === 'log' &&
      (centerAnchor.price <= 0 || initialAnchor.price <= 0))
  )
    return null

  const centerIndex = drawingIndexAtTime(bars, centerAnchor.time)
  const initialIndex = drawingIndexAtTime(bars, initialAnchor.time)
  if (centerIndex === null || initialIndex === null) return null
  const lastIndex = bars.length - 1
  const center = {
    x:
      geometry.plotX +
      barCentreX(centerIndex, lastIndex, viewport, geometry.plotWidth),
    y: scale.toY(centerAnchor.price),
  }
  const initialPoint = {
    x:
      geometry.plotX +
      barCentreX(initialIndex, lastIndex, viewport, geometry.plotWidth),
    y: scale.toY(initialAnchor.price),
  }
  const initialRadius = Math.hypot(
    initialPoint.x - center.x,
    initialPoint.y - center.y,
  )
  if (
    !Number.isFinite(initialRadius) ||
    !(initialRadius > 1e-6) ||
    !Number.isFinite(center.x + center.y) ||
    !Number.isFinite(initialPoint.x + initialPoint.y)
  )
    return null

  const initialAngle = Math.atan2(
    initialPoint.y - center.y,
    initialPoint.x - center.x,
  )
  const maxAngle = FIBONACCI_SPIRAL_TURNS * Math.PI * 2
  const sampleCount = FIBONACCI_SPIRAL_TURNS * FIBONACCI_SPIRAL_SAMPLES_PER_TURN
  const logGoldenRatio = Math.log(FIBONACCI_SPIRAL_GOLDEN_RATIO)
  const points = Array.from({ length: sampleCount + 1 }, (_, index) => {
    const progress = (maxAngle * index) / sampleCount
    const radius =
      initialRadius * Math.exp((2 * progress * logGoldenRatio) / Math.PI)
    const angle = initialAngle + progress
    return {
      x: center.x + radius * Math.cos(angle),
      y: center.y + radius * Math.sin(angle),
    }
  })
  if (!points.every((point) => Number.isFinite(point.x + point.y))) return null
  return { center, initialPoint, points }
}
