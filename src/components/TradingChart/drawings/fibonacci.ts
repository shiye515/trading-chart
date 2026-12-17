import type { PriceScaleState } from '../scale.js'
import type { FibonacciLevelConfig } from './types.js'

export const MAX_FIBONACCI_LEVELS = 24

export const DEFAULT_FIBONACCI_RATIOS = [
  0, 0.236, 0.382, 0.5, 0.618, 0.786, 1,
] as const

/** Returns independent settings for the common visible retracement levels. */
export function createDefaultFibonacciLevels(): FibonacciLevelConfig[] {
  return DEFAULT_FIBONACCI_RATIOS.map((coefficient) => ({
    coefficient,
    visible: true,
    label: '',
    color: null,
  }))
}

/**
 * Interpolates from the second anchor at ratio 0 to the first at ratio 1.
 * Percent and indexed scales are affine transforms of raw price, so they use
 * the same linear interpolation. Log price uses geometric interpolation.
 */
export function calculateFibonacciLevelPrice(
  firstPrice: number,
  secondPrice: number,
  coefficient: number,
  mode: PriceScaleState['mode'],
): number | null {
  if (
    !Number.isFinite(firstPrice) ||
    !Number.isFinite(secondPrice) ||
    !Number.isFinite(coefficient)
  )
    return null

  if (coefficient === 0) return secondPrice
  if (coefficient === 1) return firstPrice

  if (mode === 'log') {
    if (firstPrice <= 0 || secondPrice <= 0) return null
    const value = Math.exp(
      Math.log(secondPrice) +
        (Math.log(firstPrice) - Math.log(secondPrice)) * coefficient,
    )
    return Number.isFinite(value) && value > 0 ? value : null
  }

  const value = secondPrice + (firstPrice - secondPrice) * coefficient
  return Number.isFinite(value) ? value : null
}
