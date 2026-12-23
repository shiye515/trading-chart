import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import { barCentreX, type PriceScale } from '../scale.js'
import { drawingIndexAtTime } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const GANN_BOX_RATIOS = [
  0,
  1 / 8,
  1 / 4,
  3 / 8,
  1 / 2,
  5 / 8,
  3 / 4,
  7 / 8,
  1,
] as const

export interface GannBoxPoint {
  x: number
  y: number
}

export interface GannBoxPriceLevel {
  ratio: (typeof GANN_BOX_RATIOS)[number]
  price: number
  segment: [GannBoxPoint, GannBoxPoint]
}

export interface GannBoxTimeLevel {
  ratio: (typeof GANN_BOX_RATIOS)[number]
  segment: [GannBoxPoint, GannBoxPoint]
}

export interface GannBoxGeometry {
  rectangle: [GannBoxPoint, GannBoxPoint, GannBoxPoint, GannBoxPoint]
  priceLevels: GannBoxPriceLevel[]
  timeLevels: GannBoxTimeLevel[]
}

function transformedPrice(
  price: number,
  mode: PriceScale['mode'],
): number | null {
  if (!Number.isFinite(price) || (mode === 'log' && price <= 0)) return null
  const value = mode === 'log' ? Math.log(price) : price
  return Number.isFinite(value) ? value : null
}

export function gannBoxGeometryFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): GannBoxGeometry | null {
  const first = anchors[0]
  const second = anchors[1]
  if (!first || !second || !bars.length || !(geometry.plotWidth > 0))
    return null
  if (
    !Number.isFinite(first.time) ||
    !Number.isFinite(second.time) ||
    transformedPrice(first.price, scale.mode) === null ||
    transformedPrice(second.price, scale.mode) === null
  )
    return null
  const firstIndex = drawingIndexAtTime(bars, first.time)
  const secondIndex = drawingIndexAtTime(bars, second.time)
  if (firstIndex === null || secondIndex === null || firstIndex === secondIndex)
    return null
  const firstValue = transformedPrice(first.price, scale.mode)!
  const secondValue = transformedPrice(second.price, scale.mode)!
  if (firstValue === secondValue) return null

  const lastIndex = bars.length - 1
  const firstPoint = {
    x:
      geometry.plotX +
      barCentreX(firstIndex, lastIndex, viewport, geometry.plotWidth),
    y: scale.toY(first.price),
  }
  const secondPoint = {
    x:
      geometry.plotX +
      barCentreX(secondIndex, lastIndex, viewport, geometry.plotWidth),
    y: scale.toY(second.price),
  }
  if (
    !Number.isFinite(firstPoint.x) ||
    !Number.isFinite(firstPoint.y) ||
    !Number.isFinite(secondPoint.x) ||
    !Number.isFinite(secondPoint.y) ||
    firstPoint.x === secondPoint.x ||
    firstPoint.y === secondPoint.y
  )
    return null

  const left = Math.min(firstPoint.x, secondPoint.x)
  const right = Math.max(firstPoint.x, secondPoint.x)
  const top = Math.min(firstPoint.y, secondPoint.y)
  const bottom = Math.max(firstPoint.y, secondPoint.y)
  const priceLevels = GANN_BOX_RATIOS.flatMap((ratio): GannBoxPriceLevel[] => {
    const y = firstPoint.y + (secondPoint.y - firstPoint.y) * ratio
    const price = scale.fromY(y)
    if (!Number.isFinite(y) || !Number.isFinite(price)) return []
    if (scale.mode === 'log' && price <= 0) return []
    return [
      {
        ratio,
        price,
        segment: [
          { x: left, y },
          { x: right, y },
        ],
      },
    ]
  })
  const timeLevels = GANN_BOX_RATIOS.map((ratio): GannBoxTimeLevel => {
    const x = firstPoint.x + (secondPoint.x - firstPoint.x) * ratio
    return {
      ratio,
      segment: [
        { x, y: top },
        { x, y: bottom },
      ],
    }
  })

  return {
    rectangle: [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ],
    priceLevels,
    timeLevels,
  }
}
