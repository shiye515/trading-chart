import { formatChange, formatValue } from './format.js'
import type { Bar } from './model.js'
import type { DrawingAnchor } from './drawings/types.js'

export interface MeasurementMetrics {
  priceChange: number
  percentChange: number | null
  barCount: number
  elapsedMs: number
  tickCount: number | null
}

export interface MeasurementState {
  start: DrawingAnchor
  end: DrawingAnchor
  dragging: boolean
  tickSize: number | null
}

function closestBarIndex(bars: readonly Bar[], time: number): number | null {
  if (!bars.length || !Number.isFinite(time)) return null
  let low = 0
  let high = bars.length
  while (low < high) {
    const middle = (low + high) >>> 1
    if (bars[middle]!.time < time) low = middle + 1
    else high = middle
  }
  if (low === 0) return 0
  if (low === bars.length) return bars.length - 1
  const earlier = low - 1
  return time - bars[earlier]!.time <= bars[low]!.time - time ? earlier : low
}

/** Calculate the signed movement between two raw-price/time anchors. */
export function measureRange(
  bars: readonly Bar[],
  start: DrawingAnchor,
  end: DrawingAnchor,
  tickSize?: number | null,
): MeasurementMetrics {
  const priceChange = end.price - start.price
  const startIndex = closestBarIndex(bars, start.time)
  const endIndex = closestBarIndex(bars, end.time)
  return {
    priceChange,
    percentChange: start.price > 0 ? (priceChange / start.price) * 100 : null,
    barCount:
      startIndex === null || endIndex === null
        ? 0
        : Math.abs(endIndex - startIndex),
    elapsedMs: Math.abs(end.time - start.time),
    tickCount:
      tickSize != null && Number.isFinite(tickSize) && tickSize > 0
        ? Math.round(priceChange / tickSize)
        : null,
  }
}

export function formatElapsedTime(elapsedMs: number): string {
  const totalMinutes = Math.floor(Math.max(0, elapsedMs) / 60_000)
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60
  if (days) return `${days}d ${hours}h ${minutes}m`
  if (hours) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

/** Compact label shared by the ruler overlay and its tests. */
export function formatMeasurementLabel(metrics: MeasurementMetrics): string {
  const movement =
    metrics.percentChange === null
      ? `${metrics.priceChange < 0 ? '' : '+'}${formatValue(metrics.priceChange)}`
      : formatChange(metrics.priceChange, metrics.percentChange)
  const ticks =
    metrics.tickCount === null
      ? ''
      : ` · ${metrics.tickCount < 0 ? '' : '+'}${formatValue(metrics.tickCount)} ticks`
  const bars = `${metrics.barCount} ${metrics.barCount === 1 ? 'bar' : 'bars'}`
  return `${movement}${ticks} · ${bars} · ${formatElapsedTime(metrics.elapsedMs)}`
}
