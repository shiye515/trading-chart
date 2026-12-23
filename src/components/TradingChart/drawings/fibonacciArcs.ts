import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import { barCentreX, type PriceScale } from '../scale.js'
import { drawingIndexAtTime } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const FIBONACCI_ARCS_RATIOS = [0.382, 0.5, 0.618] as const

const ARC_SEGMENTS = 64

export interface FibonacciArcPoint {
  x: number
  y: number
}

export interface FibonacciArcPath {
  ratio: (typeof FIBONACCI_ARCS_RATIOS)[number]
  radius: number
  intersection: FibonacciArcPoint
  price: number
  points: FibonacciArcPoint[]
}

export interface FibonacciArcsGeometry {
  baseline: [FibonacciArcPoint, FibonacciArcPoint]
  arcs: FibonacciArcPath[]
}

export function fibonacciArcsGeometryFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): FibonacciArcsGeometry | null {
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
  const originPoint = {
    x:
      geometry.plotX +
      barCentreX(originIndex, bars.length - 1, viewport, geometry.plotWidth),
    y: scale.toY(origin.price),
  }
  const endpointPoint = {
    x:
      geometry.plotX +
      barCentreX(endpointIndex, bars.length - 1, viewport, geometry.plotWidth),
    y: scale.toY(endpoint.price),
  }
  const deltaX = endpointPoint.x - originPoint.x
  const deltaY = endpointPoint.y - originPoint.y
  const anchorDistance = Math.hypot(deltaX, deltaY)
  if (
    !Number.isFinite(anchorDistance) ||
    !(anchorDistance > 1e-6) ||
    !Number.isFinite(originPoint.x + originPoint.y) ||
    !Number.isFinite(endpointPoint.x + endpointPoint.y)
  )
    return null

  const direction = Math.atan2(deltaY, deltaX)
  const arcs: FibonacciArcPath[] = []
  for (const ratio of FIBONACCI_ARCS_RATIOS) {
    const radius = anchorDistance * ratio
    const points = Array.from({ length: ARC_SEGMENTS + 1 }, (_, index) => {
      const angle = direction - Math.PI / 2 + (Math.PI * index) / ARC_SEGMENTS
      return {
        x: originPoint.x + radius * Math.cos(angle),
        y: originPoint.y + radius * Math.sin(angle),
      }
    })
    const intersection = {
      x: originPoint.x + deltaX * ratio,
      y: originPoint.y + deltaY * ratio,
    }
    const price = scale.fromY(intersection.y)
    if (
      !points.every((point) => Number.isFinite(point.x + point.y)) ||
      !Number.isFinite(price) ||
      (scale.mode === 'log' && price <= 0)
    )
      continue
    arcs.push({ ratio, radius, intersection, price, points })
  }

  return { baseline: [originPoint, endpointPoint], arcs }
}
