import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import type { PriceScale } from '../scale.js'
import { calculateFibonacciLevelPrice } from './fibonacci.js'
import { drawingAnchorToPoint } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const FIBONACCI_FAN_RATIOS = [0.382, 0.5, 0.618] as const

export type FibonacciFanPoint = { x: number; y: number }

export interface FibonacciFanPath {
  ratio: (typeof FIBONACCI_FAN_RATIOS)[number]
  price: number
  segment: [FibonacciFanPoint, FibonacciFanPoint]
}

export function calculateFibonacciFanTargets(
  originPrice: number,
  endpointPrice: number,
  mode: PriceScale['mode'],
): { ratio: (typeof FIBONACCI_FAN_RATIOS)[number]; price: number }[] {
  const targets: {
    ratio: (typeof FIBONACCI_FAN_RATIOS)[number]
    price: number
  }[] = []
  for (const ratio of FIBONACCI_FAN_RATIOS) {
    const price = calculateFibonacciLevelPrice(
      endpointPrice,
      originPrice,
      ratio,
      mode,
    )
    if (price !== null) targets.push({ ratio, price })
  }
  return targets
}

export function projectFibonacciFanRay(
  origin: FibonacciFanPoint,
  endpoint: FibonacciFanPoint,
  geometry: ChartGeometry,
): [FibonacciFanPoint, FibonacciFanPoint] | null {
  const deltaX = endpoint.x - origin.x
  const deltaY = endpoint.y - origin.y
  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return null
  if (Math.abs(deltaX) < 1e-9) return [origin, endpoint]
  const left = geometry.plotX
  const right = geometry.plotX + geometry.plotWidth
  const edgeX = deltaX > 0 ? right : left
  if ((deltaX > 0 && origin.x >= right) || (deltaX < 0 && origin.x <= left))
    return null
  const edgeY = origin.y + ((edgeX - origin.x) / deltaX) * deltaY
  if (!Number.isFinite(edgeY)) return null
  return [origin, { x: edgeX, y: edgeY }]
}

export function fibonacciFanPathsFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): FibonacciFanPath[] {
  const origin = anchors[0]
  const endpoint = anchors[1]
  if (!origin || !endpoint) return []
  const originPoint = drawingAnchorToPoint(
    origin,
    bars,
    viewport,
    geometry,
    scale,
  )
  if (!originPoint) return []
  const paths: FibonacciFanPath[] = []
  for (const target of calculateFibonacciFanTargets(
    origin.price,
    endpoint.price,
    scale.mode,
  )) {
    const endpointPoint = drawingAnchorToPoint(
      { time: endpoint.time, price: target.price },
      bars,
      viewport,
      geometry,
      scale,
    )
    if (!endpointPoint) continue
    const segment = projectFibonacciFanRay(originPoint, endpointPoint, geometry)
    if (segment) paths.push({ ...target, segment })
  }
  return paths
}
