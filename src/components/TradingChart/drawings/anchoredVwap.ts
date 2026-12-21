import type { Bar } from '../model.js'
import type { DrawingAnchor } from './types.js'

export interface AnchoredVwapPoint {
  time: number
  value: number
}

export interface SnappedVwapAnchor {
  index: number
  anchor: DrawingAnchor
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

export function snapAnchoredVwapAnchor(
  bars: readonly Bar[],
  time: number,
): SnappedVwapAnchor | null {
  const index = nearestBarIndex(bars, time)
  if (index === null) return null
  const bar = bars[index]!
  if (!Number.isFinite(bar.close)) return null
  return { index, anchor: { time: bar.time, price: bar.close } }
}

export function calculateAnchoredVwap(
  bars: readonly Bar[],
  anchorTime: number,
): AnchoredVwapPoint[] {
  const snapped = snapAnchoredVwapAnchor(bars, anchorTime)
  if (!snapped) return []

  let cumulativeVolume = 0
  let cumulativeValue = 0
  const output: AnchoredVwapPoint[] = []
  for (let index = snapped.index; index < bars.length; index++) {
    const bar = bars[index]!
    const hasValidOhlc =
      Number.isFinite(bar.open) &&
      Number.isFinite(bar.high) &&
      Number.isFinite(bar.low) &&
      Number.isFinite(bar.close)
    if (hasValidOhlc && Number.isFinite(bar.volume) && bar.volume > 0) {
      const typicalPrice = (bar.high + bar.low + bar.close) / 3
      if (Number.isFinite(typicalPrice)) {
        const weightedPrice = typicalPrice * bar.volume
        const nextValue = cumulativeValue + weightedPrice
        const nextVolume = cumulativeVolume + bar.volume
        if (
          Number.isFinite(weightedPrice) &&
          Number.isFinite(nextValue) &&
          Number.isFinite(nextVolume)
        ) {
          cumulativeValue = nextValue
          cumulativeVolume = nextVolume
        }
      }
    }
    if (cumulativeVolume > 0) {
      const value = cumulativeValue / cumulativeVolume
      if (Number.isFinite(value)) output.push({ time: bar.time, value })
    }
  }
  return output
}
