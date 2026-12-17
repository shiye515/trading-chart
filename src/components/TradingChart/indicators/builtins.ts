import type { Bar } from '../model.js'
import type { IndicatorDefinition, IndicatorPoint } from './types.js'

const closes = (bars: readonly Bar[]): number[] => bars.map((bar) => bar.close)

function points(
  bars: readonly Bar[],
  columns: Record<string, readonly (number | null)[]>,
): IndicatorPoint[] {
  return bars.map((bar, index) => ({
    time: bar.time,
    values: Object.fromEntries(
      Object.entries(columns).map(([id, values]) => [
        id,
        values[index] ?? null,
      ]),
    ),
  }))
}

function sma(values: readonly number[], period: number): (number | null)[] {
  const output: (number | null)[] = Array(values.length).fill(null)
  if (!Number.isInteger(period) || period < 1) return output
  let sum = 0
  let invalid = 0
  for (let i = 0; i < values.length; i++) {
    const current = values[i]!
    if (Number.isFinite(current)) sum += current
    else invalid++
    if (i >= period) {
      const expired = values[i - period]!
      if (Number.isFinite(expired)) sum -= expired
      else invalid--
    }
    if (i >= period - 1 && invalid === 0) output[i] = sum / period
  }
  return output
}

function ema(
  values: readonly (number | null)[],
  period: number,
): (number | null)[] {
  const output: (number | null)[] = Array(values.length).fill(null)
  if (!Number.isInteger(period) || period < 1 || values.length < period)
    return output
  const alpha = 2 / (period + 1)
  let value: number | null = null
  let seedSum = 0
  let seedCount = 0
  for (let i = 0; i < values.length; i++) {
    const current = values[i]
    if (typeof current !== 'number' || !Number.isFinite(current)) {
      value = null
      seedSum = 0
      seedCount = 0
      continue
    }
    if (value === null) {
      seedSum += current
      seedCount++
      if (seedCount === period) {
        value = seedSum / period
        output[i] = value
      }
    } else {
      value = current * alpha + value * (1 - alpha)
      output[i] = value
    }
  }
  return output
}

const integerInput = (
  id: string,
  name: string,
  value: number,
  min = 1,
  max = 500,
) => ({
  id,
  name,
  default: value,
  min,
  max,
  step: 1,
})

const period = (
  inputs: Readonly<Record<string, number>>,
  id: string,
  fallback: number,
) => {
  const value = inputs[id] ?? fallback
  return Number.isFinite(value)
    ? Math.max(1, Math.min(500, Math.trunc(value)))
    : fallback
}

export const SMA: IndicatorDefinition = {
  id: 'sma',
  name: 'Moving Average',
  shortName: 'SMA',
  pane: 'overlay',
  inputs: [integerInput('period', 'Length', 9)],
  plots: [{ id: 'sma', name: 'SMA', type: 'line', color: '#2962ff' }],
  calculate(bars, inputs) {
    const result = sma(closes(bars), period(inputs, 'period', 9))
    return points(bars, { sma: result })
  },
}

export const EMA: IndicatorDefinition = {
  id: 'ema',
  name: 'Exponential Moving Average',
  shortName: 'EMA',
  pane: 'overlay',
  inputs: [integerInput('period', 'Length', 9)],
  plots: [{ id: 'ema', name: 'EMA', type: 'line', color: '#ff6d00' }],
  calculate(bars, inputs) {
    const result = ema(closes(bars), period(inputs, 'period', 9))
    return points(bars, { ema: result })
  },
}

export const RSI: IndicatorDefinition = {
  id: 'rsi',
  name: 'Relative Strength Index',
  shortName: 'RSI',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 14)],
  plots: [{ id: 'rsi', name: 'RSI', type: 'line', color: '#7e57c2' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 14)
    const output: (number | null)[] = Array(bars.length).fill(null)
    let gain = 0
    let loss = 0
    let seedCount = 0
    let previous =
      bars[0] && Number.isFinite(bars[0].close) ? bars[0].close : null
    const currentValue = () =>
      loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss)
    for (let i = 1; i < bars.length; i++) {
      const current = bars[i]!.close
      if (previous === null || !Number.isFinite(current)) {
        gain = 0
        loss = 0
        seedCount = 0
        previous = Number.isFinite(current) ? current : null
        continue
      }
      const change = current - previous
      if (seedCount < length) {
        gain += Math.max(0, change)
        loss += Math.max(0, -change)
        seedCount++
        if (seedCount === length) {
          gain /= length
          loss /= length
          output[i] = currentValue()
        }
      } else {
        gain = (gain * (length - 1) + Math.max(0, change)) / length
        loss = (loss * (length - 1) + Math.max(0, -change)) / length
        output[i] = currentValue()
      }
      previous = current
    }
    return points(bars, { rsi: output })
  },
}

export const MACD: IndicatorDefinition = {
  id: 'macd',
  name: 'MACD',
  shortName: 'MACD',
  pane: 'separate',
  inputs: [
    integerInput('fast', 'Fast length', 12),
    integerInput('slow', 'Slow length', 26),
    integerInput('signal', 'Signal length', 9),
  ],
  plots: [
    { id: 'macd', name: 'MACD', type: 'line', color: '#2962ff' },
    { id: 'signal', name: 'Signal', type: 'line', color: '#ff6d00' },
    { id: 'histogram', name: 'Histogram', type: 'histogram', color: '#26a69a' },
  ],
  calculate(bars, inputs) {
    let fast = period(inputs, 'fast', 12)
    let slow = period(inputs, 'slow', 26)
    if (fast > slow) [fast, slow] = [slow, fast]
    const fastValues = ema(closes(bars), fast)
    const slowValues = ema(closes(bars), slow)
    const macd: (number | null)[] = bars.map((_, i) =>
      fastValues[i] === null || slowValues[i] === null
        ? null
        : fastValues[i]! - slowValues[i]!,
    )
    const signalLength = period(inputs, 'signal', 9)
    const first = macd.findIndex((value) => value !== null)
    const signal: (number | null)[] = Array(bars.length).fill(null)
    if (first >= 0 && bars.length - first >= signalLength) {
      const valid = macd.slice(first)
      const calculated = ema(valid, signalLength)
      for (let i = 0; i < calculated.length; i++)
        signal[first + i] = calculated[i]!
    }
    const histogram = macd.map((value, i) =>
      value === null || signal[i] === null ? null : value - signal[i]!,
    )
    return points(bars, { macd, signal, histogram })
  },
}

export const BOLLINGER_BANDS: IndicatorDefinition = {
  id: 'bollingerBands',
  name: 'Bollinger Bands',
  shortName: 'BB',
  pane: 'overlay',
  inputs: [
    integerInput('period', 'Length', 20),
    {
      id: 'deviation',
      name: 'Deviation',
      default: 2,
      min: 0.1,
      max: 10,
      step: 0.1,
    },
  ],
  plots: [
    { id: 'upper', name: 'Upper', type: 'line', color: '#ff6d00' },
    { id: 'middle', name: 'Basis', type: 'line', color: '#2962ff' },
    { id: 'lower', name: 'Lower', type: 'line', color: '#ff6d00' },
  ],
  calculate(bars, inputs) {
    const values = closes(bars)
    const length = period(inputs, 'period', 20)
    const deviation = Number.isFinite(inputs.deviation)
      ? Math.max(0.1, Math.min(10, inputs.deviation!))
      : 2
    const middle: (number | null)[] = Array(values.length).fill(null)
    const upper: (number | null)[] = Array(values.length).fill(null)
    const lower: (number | null)[] = Array(values.length).fill(null)
    for (let i = length - 1; i < values.length; i++) {
      const slice = values.slice(i - length + 1, i + 1)
      if (!slice.every(Number.isFinite)) continue
      const average = slice.reduce((sum, value) => sum + value, 0) / length
      const variance =
        slice.reduce((sum, value) => sum + (value - average) ** 2, 0) / length
      const spread = Math.sqrt(variance) * deviation
      middle[i] = average
      upper[i] = average + spread
      lower[i] = average - spread
    }
    return points(bars, { upper, middle, lower })
  },
}

export const BUILTIN_INDICATORS = [
  SMA,
  EMA,
  RSI,
  MACD,
  BOLLINGER_BANDS,
] as const
