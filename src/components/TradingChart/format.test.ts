import { describe, expect, it } from 'vitest'
import {
  NO_VALUE,
  formatChange,
  formatCompact,
  formatValue,
  pricePrecisionFromTickSize,
} from './format.js'

describe('pricePrecisionFromTickSize', () => {
  it('finds the minimum decimal count for integer and fractional ticks', () => {
    expect(pricePrecisionFromTickSize(1, 1)).toBe(0)
    expect(pricePrecisionFromTickSize(1, 100)).toBe(2)
    expect(pricePrecisionFromTickSize(5, 100)).toBe(2)
    expect(pricePrecisionFromTickSize(25, 100)).toBe(2)
    expect(pricePrecisionFromTickSize(1, 1000)).toBe(3)
  })

  it('returns null for invalid metadata or ticks without a finite 0–10 decimal form', () => {
    expect(pricePrecisionFromTickSize(0, 100)).toBeNull()
    expect(pricePrecisionFromTickSize(-1, 100)).toBeNull()
    expect(pricePrecisionFromTickSize(1.5, 100)).toBeNull()
    expect(pricePrecisionFromTickSize(1, 0)).toBeNull()
    expect(pricePrecisionFromTickSize(1, 3)).toBeNull()
  })
})

describe('formatValue', () => {
  it('shows two decimals', () => {
    expect(formatValue(300.12)).toBe('300.12')
    expect(formatValue(1.5)).toBe('1.50')
    expect(formatValue(0)).toBe('0.00')
  })

  it('keeps four significant digits for small values', () => {
    expect(formatValue(0.00123)).toBe('0.001230')
    expect(formatValue(1234.5)).toBe('1234.50')
  })

  it('uses a valid explicit precision and falls back for invalid values', () => {
    expect(formatValue(1.23456, 0)).toBe('1')
    expect(formatValue(1.23456, 3)).toBe('1.235')
    expect(formatValue(1.23456, 11)).toBe('1.23')
    expect(formatValue(1.23456, 2.5)).toBe('1.23')
    expect(formatValue(1.23456, Number.NaN)).toBe('1.23')
  })

  it('uses the typographic minus sign', () => {
    expect(formatValue(-1.04)).toBe('\u22121.04')
  })

  it('shows a placeholder for values that do not exist', () => {
    expect(formatValue(Number.NaN)).toBe(NO_VALUE)
  })
})

describe('formatCompact', () => {
  it('leaves values below a thousand alone', () => {
    expect(formatCompact(0)).toBe('0')
    expect(formatCompact(999)).toBe('999')
  })

  it('adds a thousands unit with two decimals', () => {
    expect(formatCompact(118_230)).toBe('118.23K')
    expect(formatCompact(1_500_000)).toBe('1.50M')
    expect(formatCompact(2_500_000_000)).toBe('2.50B')
  })

  it('keeps the sign', () => {
    expect(formatCompact(-5_000)).toBe('\u22125.00K')
  })
})

describe('formatChange', () => {
  it('prefixes both numbers with their sign', () => {
    expect(formatChange(1.04, 0.3)).toBe('+1.04 (+0.30%)')
    expect(formatChange(-1.04, -0.3)).toBe('\u22121.04 (\u22120.30%)')
  })

  it('uses explicit precision for price change but keeps percent at two decimals', () => {
    expect(formatChange(1.23456, 0.3, 3)).toBe('+1.235 (+0.30%)')
    expect(formatChange(1.23456, 0.3, 0)).toBe('+1 (+0.30%)')
  })

  it('shows a placeholder when there is nothing to compare with', () => {
    expect(formatChange(Number.NaN, Number.NaN)).toBe(NO_VALUE)
  })
})
