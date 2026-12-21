import { describe, expect, it } from 'vitest'
import {
  calculateFibonacciExtensionPrice,
  FIBONACCI_EXTENSION_RATIOS,
} from './fibonacciExtension.js'

describe('Fibonacci Extension prices', () => {
  it('projects bullish ratios from the pullback point', () => {
    expect(FIBONACCI_EXTENSION_RATIOS).toEqual([0, 0.618, 1, 1.618, 2.618])
    expect(calculateFibonacciExtensionPrice(100, 120, 110, 0, 'regular')).toBe(
      110,
    )
    expect(calculateFibonacciExtensionPrice(100, 120, 110, 1, 'regular')).toBe(
      130,
    )
    expect(
      calculateFibonacciExtensionPrice(100, 120, 110, 1.618, 'regular'),
    ).toBeCloseTo(142.36)
  })

  it('projects bearish ratios in the impulse direction', () => {
    expect(
      calculateFibonacciExtensionPrice(120, 100, 105, 0.618, 'regular'),
    ).toBeCloseTo(92.64)
    expect(calculateFibonacciExtensionPrice(120, 100, 105, 1, 'regular')).toBe(
      85,
    )
  })

  it('uses logarithmic impulse distance on log scales', () => {
    expect(
      calculateFibonacciExtensionPrice(100, 121, 110, 1, 'log'),
    ).toBeCloseTo(133.1)
    expect(
      calculateFibonacciExtensionPrice(100, 121, 110, 0.5, 'log'),
    ).toBeCloseTo(121)
    expect(calculateFibonacciExtensionPrice(-1, 10, 8, 1, 'log')).toBeNull()
  })

  it('rejects non-finite inputs and overflowed projections', () => {
    expect(
      calculateFibonacciExtensionPrice(100, Infinity, 110, 1, 'regular'),
    ).toBeNull()
    expect(
      calculateFibonacciExtensionPrice(1e308, -1e308, 1e308, 2.618, 'regular'),
    ).toBeNull()
  })
})
