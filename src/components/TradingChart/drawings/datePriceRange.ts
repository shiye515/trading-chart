import { formatValue } from '../format.js'
import type { Bar } from '../model.js'
import type { DrawingAnchor } from './types.js'

export interface DatePriceRangeMetrics {
  startTime: number
  endTime: number
  lowerPrice: number
  upperPrice: number
  priceSpan: number
  barsCrossed: number
}

function nearestBarIndex(bars: readonly Bar[], time: number): number | null {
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
  return time - bars[low - 1]!.time <= bars[low]!.time - time ? low - 1 : low
}

export function calculateDatePriceRange(
  bars: readonly Bar[],
  first: DrawingAnchor,
  second: DrawingAnchor,
): DatePriceRangeMetrics {
  const startTime = Math.min(first.time, second.time)
  const endTime = Math.max(first.time, second.time)
  const lowerPrice = Math.min(first.price, second.price)
  const upperPrice = Math.max(first.price, second.price)
  const startIndex = nearestBarIndex(bars, startTime)
  const endIndex = nearestBarIndex(bars, endTime)
  return {
    startTime,
    endTime,
    lowerPrice,
    upperPrice,
    priceSpan: upperPrice - lowerPrice,
    barsCrossed:
      startIndex === null || endIndex === null
        ? 0
        : Math.abs(endIndex - startIndex),
  }
}

function formatUtcDate(time: number): string {
  if (!Number.isFinite(time)) return 'Invalid date'
  return `${new Date(time).toISOString().slice(0, 16).replace('T', ' ')} UTC`
}

export function formatDatePriceRangeLabel(
  metrics: DatePriceRangeMetrics,
  pricePrecision?: number,
): string {
  return `${formatUtcDate(metrics.startTime)} – ${formatUtcDate(metrics.endTime)} · ${metrics.barsCrossed} bars · ${formatValue(metrics.lowerPrice, pricePrecision)}–${formatValue(metrics.upperPrice, pricePrecision)} · Δ ${formatValue(metrics.priceSpan, pricePrecision)}`
}
