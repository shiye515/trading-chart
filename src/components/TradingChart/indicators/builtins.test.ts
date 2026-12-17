import { describe, expect, it } from 'vitest'
import {
  BOLLINGER_BANDS,
  BUILTIN_INDICATORS,
  EMA,
  MACD,
  RSI,
  SMA,
} from './builtins.js'

const bars = (closes: readonly number[]) =>
  closes.map((close, index) => ({
    time: index * 60_000,
    open: close,
    high: close + 1,
    low: close - 1,
    close,
    volume: index + 1,
  }))

const value = (
  points: readonly { values: Record<string, number | null> }[],
  plot: string,
) => points.map((point) => point.values[plot] ?? null)

describe('built-in indicator definitions', () => {
  it('registers the five built-ins with the documented default parameters', () => {
    expect(BUILTIN_INDICATORS.map((item) => item.id)).toEqual([
      'sma',
      'ema',
      'rsi',
      'macd',
      'bollingerBands',
    ])
    expect(SMA.inputs[0]?.default).toBe(9)
    expect(EMA.inputs[0]?.default).toBe(9)
    expect(RSI.inputs[0]?.default).toBe(14)
    expect(MACD.inputs.map((input) => input.default)).toEqual([12, 26, 9])
    expect(BOLLINGER_BANDS.inputs.map((input) => input.default)).toEqual([
      20, 2,
    ])
  })

  it('calculates an SMA and EMA with the full-SMA seed', () => {
    const source = bars([1, 2, 3, 4, 5])
    const average = SMA.calculate(source, { period: 3 })
    const exponential = EMA.calculate(source, { period: 3 })
    expect(value(average, 'sma')).toEqual([null, null, 2, 3, 4])
    expect(value(exponential, 'ema')).toEqual([null, null, 2, 3, 4])
  })

  it('uses Wilder RSI and defines flat, rising and falling prices', () => {
    const flat = RSI.calculate(bars(Array(15).fill(10)), { period: 14 })
    const rising = RSI.calculate(
      bars(Array.from({ length: 15 }, (_, i) => i + 1)),
      { period: 14 },
    )
    const falling = RSI.calculate(
      bars(Array.from({ length: 15 }, (_, i) => 15 - i)),
      { period: 14 },
    )
    expect(value(flat, 'rsi').slice(0, 14)).toEqual(Array(14).fill(null))
    expect(value(flat, 'rsi')[14]).toBe(50)
    expect(value(rising, 'rsi')[14]).toBe(100)
    expect(value(falling, 'rsi')[14]).toBe(0)
  })

  it('warms MACD signal after the first complete slow EMA', () => {
    const result = MACD.calculate(
      bars(Array.from({ length: 40 }, (_, i) => i + 1)),
      {
        fast: 12,
        slow: 26,
        signal: 9,
      },
    )
    expect(value(result, 'macd')[24]).toBeNull()
    expect(value(result, 'macd')[25]).not.toBeNull()
    expect(value(result, 'signal')[32]).toBeNull()
    expect(value(result, 'signal')[33]).not.toBeNull()
    expect(value(result, 'histogram')[33]).toBeCloseTo(
      value(result, 'macd')[33]! - value(result, 'signal')[33]!,
    )
  })

  it('restarts MACD and signal warm-up after an invalid source gap', () => {
    const source = bars([1, 2, 3, 4, Number.NaN, 6, 7, 8, 9])
    const result = MACD.calculate(source, { fast: 2, slow: 3, signal: 2 })
    expect(value(result, 'macd').slice(4, 7)).toEqual([null, null, null])
    expect(value(result, 'macd')[7]).not.toBeNull()
    expect(value(result, 'signal')[7]).toBeNull()
    expect(value(result, 'signal')[8]).not.toBeNull()
  })

  it('uses population deviation for Bollinger bands', () => {
    const result = BOLLINGER_BANDS.calculate(bars([1, 2, 3, 4]), {
      period: 3,
      deviation: 2,
    })
    expect(value(result, 'middle')).toEqual([null, null, 2, 3])
    expect(value(result, 'upper')[2]).toBeCloseTo(2 + 2 * Math.sqrt(2 / 3))
    expect(value(result, 'lower')[2]).toBeCloseTo(2 - 2 * Math.sqrt(2 / 3))
  })

  it('returns aligned gaps for insufficient or non-finite data without mutating inputs', () => {
    const source = bars([1, 2, 3, 4, 5])
    const frozen = Object.freeze(source.map((bar) => Object.freeze({ ...bar })))
    expect(SMA.calculate(frozen, { period: 10 })).toHaveLength(frozen.length)
    expect(SMA.calculate([], { period: 3 })).toEqual([])
    const withGap = bars([1, 2, 3, Number.NaN, 5, 6, 7])
    expect(value(SMA.calculate(withGap, { period: 3 }), 'sma')).toEqual([
      null,
      null,
      2,
      null,
      null,
      null,
      6,
    ])
    expect(frozen[0]).toEqual(source[0])
    for (const definition of BUILTIN_INDICATORS) {
      const result = definition.calculate(
        withGap,
        Object.fromEntries(
          definition.inputs.map((input) => [input.id, input.default]),
        ),
      )
      expect(result.map((point) => point.time)).toEqual(
        withGap.map((bar) => bar.time),
      )
      for (const point of result) {
        for (const output of Object.values(point.values)) {
          expect(output === null || Number.isFinite(output)).toBe(true)
        }
      }
    }
  })

  it('recalculates a revised minute as the latest input snapshot', () => {
    const before = bars([10, 11, 12])
    const after = [
      ...before.slice(0, -1),
      { ...before[2]!, close: 20, high: 20 },
    ]
    expect(value(SMA.calculate(before, { period: 2 }), 'sma')[2]).toBe(11.5)
    expect(value(SMA.calculate(after, { period: 2 }), 'sma')[2]).toBe(15.5)
  })
})
