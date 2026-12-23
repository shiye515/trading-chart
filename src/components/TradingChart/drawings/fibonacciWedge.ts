import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import { barCentreX, type PriceScale } from '../scale.js'
import { drawingIndexAtTime } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const FIBONACCI_WEDGE_RATIOS = [
  0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236, 4.618,
] as const

const WEDGE_HALF_ANGLE = Math.PI / 4
const ARC_SEGMENTS = 24

export interface FibonacciWedgePoint {
  x: number
  y: number
}

export interface FibonacciWedgeLevel {
  ratio: (typeof FIBONACCI_WEDGE_RATIOS)[number]
  radius: number
  price: number
  intersection: FibonacciWedgePoint
  points: FibonacciWedgePoint[]
}

export interface FibonacciWedgeGeometry {
  center: FibonacciWedgePoint
  direction: number
  levels: FibonacciWedgeLevel[]
  boundaries: [
    [FibonacciWedgePoint, FibonacciWedgePoint],
    [FibonacciWedgePoint, FibonacciWedgePoint],
  ]
  fill: FibonacciWedgePoint[]
}

export function fibonacciWedgeGeometryFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): FibonacciWedgeGeometry | null {
  const origin = anchors[0]
  const endpoint = anchors[1]
  if (!origin || !endpoint || !bars.length || !(geometry.plotWidth > 0))
    return null
  if (
    !Number.isFinite(origin.time) ||
    !Number.isFinite(endpoint.time) ||
    !Number.isFinite(origin.price) ||
    !Number.isFinite(endpoint.price) ||
    (scale.mode === 'log' && (origin.price <= 0 || endpoint.price <= 0))
  )
    return null

  const originIndex = drawingIndexAtTime(bars, origin.time)
  const endpointIndex = drawingIndexAtTime(bars, endpoint.time)
  if (originIndex === null || endpointIndex === null) return null
  const lastIndex = bars.length - 1
  const center = {
    x:
      geometry.plotX +
      barCentreX(originIndex, lastIndex, viewport, geometry.plotWidth),
    y: scale.toY(origin.price),
  }
  const endpointPoint = {
    x:
      geometry.plotX +
      barCentreX(endpointIndex, lastIndex, viewport, geometry.plotWidth),
    y: scale.toY(endpoint.price),
  }
  const deltaX = endpointPoint.x - center.x
  const deltaY = endpointPoint.y - center.y
  const baseRadius = Math.hypot(deltaX, deltaY)
  if (
    !Number.isFinite(baseRadius) ||
    !(baseRadius > 1e-6) ||
    !Number.isFinite(center.x + center.y) ||
    !Number.isFinite(endpointPoint.x + endpointPoint.y)
  )
    return null

  const direction = Math.atan2(deltaY, deltaX)
  const levels: FibonacciWedgeLevel[] = []
  for (const ratio of FIBONACCI_WEDGE_RATIOS) {
    const radius = baseRadius * ratio
    const points = Array.from({ length: ARC_SEGMENTS + 1 }, (_, index) => {
      const angle =
        direction -
        WEDGE_HALF_ANGLE +
        (2 * WEDGE_HALF_ANGLE * index) / ARC_SEGMENTS
      return {
        x: center.x + radius * Math.cos(angle),
        y: center.y + radius * Math.sin(angle),
      }
    })
    const intersection = {
      x: center.x + deltaX * ratio,
      y: center.y + deltaY * ratio,
    }
    const price = scale.fromY(intersection.y)
    if (
      !points.every((point) => Number.isFinite(point.x + point.y)) ||
      !Number.isFinite(price) ||
      (scale.mode === 'log' && price <= 0)
    )
      continue
    levels.push({ ratio, radius, price, intersection, points })
  }

  const outer = levels.at(-1)
  if (!outer) return null
  const leftOuter = outer.points[0]!
  const rightOuter = outer.points.at(-1)!
  const boundaries: FibonacciWedgeGeometry['boundaries'] = [
    [center, leftOuter],
    [center, rightOuter],
  ]
  const fill = [center, ...outer.points]
  if (!fill.every((point) => Number.isFinite(point.x + point.y))) return null
  return { center, direction, levels, boundaries, fill }
}
