import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import { barCentreX, indexAtX, type PriceScale } from '../scale.js'
import { drawingIndexAtTime } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const GANN_FAN_ANGLES = [
  { label: '1x8', multiplier: 1 / 8 },
  { label: '1x4', multiplier: 1 / 4 },
  { label: '1x3', multiplier: 1 / 3 },
  { label: '1x2', multiplier: 1 / 2 },
  { label: '1x1', multiplier: 1 },
  { label: '2x1', multiplier: 2 },
  { label: '3x1', multiplier: 3 },
  { label: '4x1', multiplier: 4 },
  { label: '8x1', multiplier: 8 },
] as const

export type GannFanAngleLabel = (typeof GANN_FAN_ANGLES)[number]['label']

export interface GannFanPoint {
  x: number
  y: number
}

export interface GannFanTarget {
  angle: GannFanAngleLabel
  multiplier: number
  price: number
}

export interface GannFanPath extends GannFanTarget {
  segment: [GannFanPoint, GannFanPoint]
}

/** Projects the calibrated Gann slopes to a source-bar-index distance. */
export function calculateGannFanTargets(
  originPrice: number,
  calibrationPrice: number,
  indexDelta: number,
  targetIndexDelta: number,
  mode: PriceScale['mode'],
): GannFanTarget[] {
  if (
    !Number.isFinite(originPrice) ||
    !Number.isFinite(calibrationPrice) ||
    !Number.isFinite(indexDelta) ||
    !Number.isFinite(targetIndexDelta) ||
    !(indexDelta > 0) ||
    targetIndexDelta < 0
  )
    return []
  if (mode === 'log' && (originPrice <= 0 || calibrationPrice <= 0)) return []

  const originValue = mode === 'log' ? Math.log(originPrice) : originPrice
  const calibrationValue =
    mode === 'log' ? Math.log(calibrationPrice) : calibrationPrice
  const priceDelta = calibrationValue - originValue
  if (!Number.isFinite(priceDelta) || priceDelta === 0) return []

  const targets: GannFanTarget[] = []
  for (const { label, multiplier } of GANN_FAN_ANGLES) {
    const targetValue =
      originValue + (priceDelta / indexDelta) * multiplier * targetIndexDelta
    const price = mode === 'log' ? Math.exp(targetValue) : targetValue
    if (!Number.isFinite(price) || (mode === 'log' && price <= 0)) continue
    targets.push({ angle: label, multiplier, price })
  }
  return targets
}

export function gannFanPathsFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): GannFanPath[] {
  const origin = anchors[0]
  const calibration = anchors[1]
  if (!origin || !calibration || !bars.length || !(geometry.plotWidth > 0))
    return []
  const originIndex = drawingIndexAtTime(bars, origin.time)
  const calibrationIndex = drawingIndexAtTime(bars, calibration.time)
  if (originIndex === null || calibrationIndex === null) return []
  const indexDelta = calibrationIndex - originIndex
  if (!(indexDelta > 0)) return []

  const lastIndex = bars.length - 1
  const rightIndex = indexAtX(
    geometry.plotWidth,
    lastIndex,
    viewport,
    geometry.plotWidth,
  )
  const targetIndexDelta = rightIndex - originIndex
  if (!Number.isFinite(targetIndexDelta) || targetIndexDelta < 0) return []
  const targets = calculateGannFanTargets(
    origin.price,
    calibration.price,
    indexDelta,
    targetIndexDelta,
    scale.mode,
  )
  const startX =
    geometry.plotX +
    barCentreX(originIndex, lastIndex, viewport, geometry.plotWidth)
  const endX = geometry.plotX + geometry.plotWidth
  const startY = scale.toY(origin.price)
  if (!Number.isFinite(startX) || !Number.isFinite(startY)) return []

  return targets.flatMap((target): GannFanPath[] => {
    const endY = scale.toY(target.price)
    if (!Number.isFinite(endY)) return []
    return [
      {
        ...target,
        segment: [
          { x: startX, y: startY },
          { x: endX, y: endY },
        ],
      },
    ]
  })
}
