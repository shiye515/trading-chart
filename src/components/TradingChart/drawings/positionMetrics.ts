import { formatValue } from '../format.js'
import type { PriceScaleState } from '../scale.js'

export type PositionDirection = 'long' | 'short'

export interface PositionMetrics {
  direction: PositionDirection
  entryPrice: number
  stopPrice: number
  targetPrice: number
  riskDistance: number
  rewardDistance: number
  riskPercent: number | null
  rewardPercent: number | null
  riskRewardRatio: 2
}

/** Derives the fixed 2R target and validates stop direction for a position. */
export function calculatePositionMetrics(
  direction: PositionDirection,
  entryPrice: number,
  stopPrice: number,
  scaleMode: PriceScaleState['mode'] = 'regular',
): PositionMetrics | null {
  if (!Number.isFinite(entryPrice) || !Number.isFinite(stopPrice)) return null
  const validStop =
    direction === 'long' ? stopPrice < entryPrice : stopPrice > entryPrice
  if (!validStop) return null

  const riskDistance = Math.abs(entryPrice - stopPrice)
  if (!(riskDistance > 0)) return null
  const rewardDistance = riskDistance * 2
  const targetPrice =
    direction === 'long'
      ? entryPrice + rewardDistance
      : entryPrice - rewardDistance
  if (!Number.isFinite(targetPrice)) return null
  if (
    scaleMode === 'log' &&
    (entryPrice <= 0 || stopPrice <= 0 || targetPrice <= 0)
  )
    return null

  return {
    direction,
    entryPrice,
    stopPrice,
    targetPrice,
    riskDistance,
    rewardDistance,
    riskPercent: entryPrice > 0 ? (riskDistance / entryPrice) * 100 : null,
    rewardPercent: entryPrice > 0 ? (rewardDistance / entryPrice) * 100 : null,
    riskRewardRatio: 2,
  }
}

/** Formats risk/reward values without implying account-level P&L. */
export function formatPositionLabel(
  metrics: PositionMetrics,
  pricePrecision?: number,
): string {
  const riskPercent =
    metrics.riskPercent === null
      ? ''
      : ` (${formatValue(metrics.riskPercent)}%)`
  const rewardPercent =
    metrics.rewardPercent === null
      ? ''
      : ` (${formatValue(metrics.rewardPercent)}%)`
  return `Risk ${formatValue(metrics.riskDistance, pricePrecision)}${riskPercent} · Reward ${formatValue(metrics.rewardDistance, pricePrecision)}${rewardPercent} · R:R 2:1`
}
