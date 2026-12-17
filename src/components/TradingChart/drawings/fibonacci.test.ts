import { describe, expect, it } from 'vitest'
import {
  calculateFibonacciLevelPrice,
  createDefaultFibonacciLevels,
  DEFAULT_FIBONACCI_RATIOS,
  MAX_FIBONACCI_LEVELS,
} from './fibonacci.js'

describe('Fibonacci level model', () => {
  it('provides independent defaults for the common visible levels', () => {
    const first = createDefaultFibonacciLevels()
    const second = createDefaultFibonacciLevels()

    expect(MAX_FIBONACCI_LEVELS).toBe(24)
    expect(DEFAULT_FIBONACCI_RATIOS).toEqual([
      0, 0.236, 0.382, 0.5, 0.618, 0.786, 1,
    ])
    expect(first.map((level) => level.coefficient)).toEqual(
      DEFAULT_FIBONACCI_RATIOS,
    )
    expect(
      first.every((level) => level.visible && !level.label && !level.color),
    ).toBe(true)
    expect(first).not.toBe(second)
    expect(first[0]).not.toBe(second[0])
  })

  it('interpolates from the second anchor to the first on affine scales', () => {
    const price = (
      coefficient: number,
      mode: 'regular' | 'percent' | 'indexed100',
    ) => calculateFibonacciLevelPrice(100, 80, coefficient, mode)

    expect(price(0, 'regular')).toBe(80)
    expect(price(0.5, 'regular')).toBe(90)
    expect(price(1, 'regular')).toBe(100)
    expect(price(0.5, 'percent')).toBe(90)
    expect(price(0.5, 'indexed100')).toBe(90)
    expect(price(-0.236, 'regular')).toBeCloseTo(75.28)
    expect(price(1.618, 'regular')).toBeCloseTo(112.36)
  })

  it('interpolates positive prices geometrically on a log scale', () => {
    expect(calculateFibonacciLevelPrice(100, 25, 0, 'log')).toBe(25)
    expect(calculateFibonacciLevelPrice(100, 25, 0.5, 'log')).toBeCloseTo(50)
    expect(calculateFibonacciLevelPrice(100, 25, 1, 'log')).toBe(100)
  })

  it('rejects non-finite values, non-positive log anchors and overflow', () => {
    expect(
      calculateFibonacciLevelPrice(Number.NaN, 25, 0.5, 'regular'),
    ).toBeNull()
    expect(
      calculateFibonacciLevelPrice(
        100,
        25,
        Number.POSITIVE_INFINITY,
        'regular',
      ),
    ).toBeNull()
    expect(calculateFibonacciLevelPrice(100, 0, 0.5, 'log')).toBeNull()
    expect(calculateFibonacciLevelPrice(100, 25, 1e308, 'log')).toBeNull()
  })
})
