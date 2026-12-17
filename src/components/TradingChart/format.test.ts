import { describe, expect, it } from 'vitest'
import { NO_VALUE, formatChange, formatCompact, formatValue } from './format.js'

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

  it('shows a placeholder when there is nothing to compare with', () => {
    expect(formatChange(Number.NaN, Number.NaN)).toBe(NO_VALUE)
  })
})
