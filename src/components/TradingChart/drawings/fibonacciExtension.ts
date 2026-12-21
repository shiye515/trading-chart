import type { PriceScaleState } from '../scale.js'

export const FIBONACCI_EXTENSION_RATIOS = [0, 0.618, 1, 1.618, 2.618] as const

/** Projects an impulse distance from the pullback point on the active price scale. */
export function calculateFibonacciExtensionPrice(
  impulseStart: number,
  impulseEnd: number,
  pullback: number,
  ratio: number,
  mode: PriceScaleState['mode'],
): number | null {
  if (
    !Number.isFinite(impulseStart) ||
    !Number.isFinite(impulseEnd) ||
    !Number.isFinite(pullback) ||
    !Number.isFinite(ratio)
  )
    return null

  if (mode === 'log') {
    if (impulseStart <= 0 || impulseEnd <= 0 || pullback <= 0) return null
    const target = Math.exp(
      Math.log(pullback) +
        (Math.log(impulseEnd) - Math.log(impulseStart)) * ratio,
    )
    return Number.isFinite(target) && target > 0 ? target : null
  }

  const target = pullback + (impulseEnd - impulseStart) * ratio
  return Number.isFinite(target) ? target : null
}
