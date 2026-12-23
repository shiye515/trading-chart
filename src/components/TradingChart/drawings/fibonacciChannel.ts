import type { Bar, ViewportState } from '../model.js'
import type { ChartGeometry } from '../renderer.js'
import { barCentreX, indexAtX, type PriceScale } from '../scale.js'
import { drawingIndexAtTime } from './coordinates.js'
import type { DrawingAnchor } from './types.js'

export const FIBONACCI_CHANNEL_RATIOS = [
  0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618,
] as const

export interface FibonacciChannelPoint {
  x: number
  y: number
}

export interface FibonacciChannelLevel {
  ratio: (typeof FIBONACCI_CHANNEL_RATIOS)[number]
  price: number
}

export interface FibonacciChannelPath extends FibonacciChannelLevel {
  startPrice: number
  endPrice: number
  segment: [FibonacciChannelPoint, FibonacciChannelPoint]
}

interface FibonacciChannelParameters {
  firstTime: number
  timeSpan: number
  firstPrice: number
  priceDelta: number
  offset: number
}

function channelParameters(
  anchors: readonly DrawingAnchor[],
  mode: PriceScale['mode'],
): FibonacciChannelParameters | null {
  const first = anchors[0]
  const second = anchors[1]
  const offsetAnchor = anchors[2]
  if (!first || !second || !offsetAnchor) return null
  if (
    !Number.isFinite(first.time) ||
    !Number.isFinite(second.time) ||
    !Number.isFinite(offsetAnchor.time) ||
    !Number.isFinite(first.price) ||
    !Number.isFinite(second.price) ||
    !Number.isFinite(offsetAnchor.price) ||
    !(second.time > first.time)
  )
    return null
  if (
    mode === 'log' &&
    (first.price <= 0 || second.price <= 0 || offsetAnchor.price <= 0)
  )
    return null

  const toAxisPrice = (price: number) =>
    mode === 'log' ? Math.log(price) : price
  const firstPrice = toAxisPrice(first.price)
  const secondPrice = toAxisPrice(second.price)
  const offsetPrice = toAxisPrice(offsetAnchor.price)
  const timeSpan = second.time - first.time
  const priceDelta = secondPrice - firstPrice
  const baselineAtOffsetTime =
    firstPrice + (priceDelta * (offsetAnchor.time - first.time)) / timeSpan
  const offset = offsetPrice - baselineAtOffsetTime
  if (
    !Number.isFinite(timeSpan) ||
    !Number.isFinite(firstPrice) ||
    !Number.isFinite(priceDelta) ||
    !Number.isFinite(baselineAtOffsetTime) ||
    !Number.isFinite(offset) ||
    offset === 0
  )
    return null
  return { firstTime: first.time, timeSpan, firstPrice, priceDelta, offset }
}

export function calculateFibonacciChannelPricesAtTime(
  anchors: readonly DrawingAnchor[],
  time: number,
  mode: PriceScale['mode'],
): FibonacciChannelLevel[] | null {
  if (!Number.isFinite(time)) return null
  const parameters = channelParameters(anchors, mode)
  if (!parameters) return null
  const baseline =
    parameters.firstPrice +
    (parameters.priceDelta * (time - parameters.firstTime)) /
      parameters.timeSpan
  if (!Number.isFinite(baseline)) return null

  const levels: FibonacciChannelLevel[] = []
  for (const ratio of FIBONACCI_CHANNEL_RATIOS) {
    const axisPrice = baseline + parameters.offset * ratio
    const price = mode === 'log' ? Math.exp(axisPrice) : axisPrice
    if (!Number.isFinite(price) || (mode === 'log' && price <= 0)) continue
    levels.push({ ratio, price })
  }
  return levels
}

function timeAtIndex(bars: readonly Bar[], index: number): number | null {
  if (!bars.length || !Number.isFinite(index) || index < 0) return null
  if (bars.length === 1) return index === 0 ? bars[0]!.time : null
  const left = Math.min(Math.floor(index), bars.length - 2)
  const interval = bars[left + 1]!.time - bars[left]!.time
  return interval > 0 && Number.isFinite(interval)
    ? bars[left]!.time + (index - left) * interval
    : null
}

export function fibonacciChannelPathsFor(
  anchors: readonly DrawingAnchor[],
  bars: readonly Bar[],
  viewport: ViewportState,
  geometry: ChartGeometry,
  scale: PriceScale,
): FibonacciChannelPath[] {
  const first = anchors[0]
  if (!first || !bars.length || !(geometry.plotWidth > 0)) return []
  const firstIndex = drawingIndexAtTime(bars, first.time)
  if (firstIndex === null) return []
  const lastIndex = bars.length - 1
  const rightIndex = indexAtX(
    geometry.plotWidth,
    lastIndex,
    viewport,
    geometry.plotWidth,
  )
  const rightTime = timeAtIndex(bars, rightIndex)
  if (rightTime === null || rightTime < first.time) return []
  const startLevels = calculateFibonacciChannelPricesAtTime(
    anchors,
    first.time,
    scale.mode,
  )
  const endLevels = calculateFibonacciChannelPricesAtTime(
    anchors,
    rightTime,
    scale.mode,
  )
  if (!startLevels || !endLevels) return []
  const startX =
    geometry.plotX +
    barCentreX(firstIndex, lastIndex, viewport, geometry.plotWidth)
  const endX = geometry.plotX + geometry.plotWidth
  const endByRatio = new Map(
    endLevels.map((level) => [level.ratio, level.price]),
  )

  return startLevels.flatMap((level): FibonacciChannelPath[] => {
    const endPrice = endByRatio.get(level.ratio)
    if (endPrice === undefined) return []
    const startY = scale.toY(level.price)
    const endY = scale.toY(endPrice)
    if (!Number.isFinite(startY) || !Number.isFinite(endY)) return []
    return [
      {
        ...level,
        startPrice: level.price,
        endPrice,
        segment: [
          { x: startX, y: startY },
          { x: endX, y: endY },
        ],
      },
    ]
  })
}
