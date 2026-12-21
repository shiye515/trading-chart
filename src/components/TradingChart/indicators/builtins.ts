import type { Bar } from '../model.js'
import { parseSession, sessionOpenBucketStart } from '../sessions.js'
import type {
  IndicatorCalculationContext,
  IndicatorDefinition,
  IndicatorPoint,
} from './types.js'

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

const exchangeDateFormatters = new Map<string, Intl.DateTimeFormat>()

function exchangeDateKey(
  time: number,
  timeZone: string | undefined,
): string | null {
  if (!Number.isFinite(time)) return null
  let zone = timeZone || 'UTC'
  let formatter = exchangeDateFormatters.get(zone)
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
    } catch {
      zone = 'UTC'
      formatter = exchangeDateFormatters.get(zone)
      if (!formatter)
        formatter = new Intl.DateTimeFormat('en-US', {
          timeZone: zone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        })
    }
    exchangeDateFormatters.set(zone, formatter)
  }
  try {
    const parts = new Map(
      formatter
        .formatToParts(new Date(time))
        .map((part) => [part.type, part.value]),
    )
    return `${parts.get('year')}-${parts.get('month')}-${parts.get('day')}`
  } catch {
    return null
  }
}

function vwapSessionKey(
  time: number,
  context: IndicatorCalculationContext | undefined,
): string | null {
  const timeZone = context?.timeZone
  const sessionOpen = sessionOpenBucketStart(
    time,
    timeZone || 'UTC',
    parseSession(context?.session ?? ''),
    context?.intervalDurationMs ?? 60_000,
  )
  if (sessionOpen !== null) return `session:${sessionOpen}`
  const localDate = exchangeDateKey(time, timeZone)
  return localDate === null ? null : `date:${localDate}`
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

function wma(
  values: readonly (number | null)[],
  length: number,
): (number | null)[] {
  const output: (number | null)[] = Array(values.length).fill(null)
  if (!Number.isInteger(length) || length < 1) return output
  const denominator = (length * (length + 1)) / 2
  for (let index = length - 1; index < values.length; index++) {
    let weightedSum = 0
    let valid = true
    for (let offset = 0; offset < length; offset++) {
      const value = values[index - length + 1 + offset]
      if (value === null || value === undefined || !Number.isFinite(value)) {
        valid = false
        break
      }
      const contribution = value * (offset + 1)
      weightedSum += contribution
      if (!Number.isFinite(contribution) || !Number.isFinite(weightedSum)) {
        valid = false
        break
      }
    }
    if (!valid) continue
    const average = weightedSum / denominator
    if (Number.isFinite(average)) output[index] = average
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

export const HULL_MOVING_AVERAGE: IndicatorDefinition = {
  id: 'hullMovingAverage',
  name: 'Hull Moving Average',
  shortName: 'HMA',
  pane: 'overlay',
  inputs: [integerInput('period', 'Length', 9)],
  plots: [{ id: 'hma', name: 'HMA', type: 'line', color: '#ab47bc' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 9)
    const halfLength = Math.max(1, Math.round(length / 2))
    const rootLength = Math.max(1, Math.round(Math.sqrt(length)))
    const shortWma = wma(closes(bars), halfLength)
    const fullWma = wma(closes(bars), length)
    const difference: (number | null)[] = Array(bars.length).fill(null)
    for (let index = 0; index < bars.length; index++) {
      const shortValue = shortWma[index]
      const fullValue = fullWma[index]
      if (shortValue === null || fullValue === null) continue
      const value = 2 * shortValue - fullValue
      if (Number.isFinite(value)) difference[index] = value
    }
    return points(bars, { hma: wma(difference, rootLength) })
  },
}

export const KAUFMAN_ADAPTIVE_MOVING_AVERAGE: IndicatorDefinition = {
  id: 'kaufmanAdaptiveMovingAverage',
  name: "Kaufman's Adaptive Moving Average",
  shortName: 'KAMA',
  pane: 'overlay',
  inputs: [
    integerInput('period', 'ER length', 10),
    integerInput('fast', 'Fast length', 2),
    integerInput('slow', 'Slow length', 30),
  ],
  plots: [{ id: 'kama', name: 'KAMA', type: 'line', color: '#00bcd4' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 10)
    const fast = period(inputs, 'fast', 2)
    const slow = period(inputs, 'slow', 30)
    const output: (number | null)[] = Array(bars.length).fill(null)
    if (fast >= slow) return points(bars, { kama: output })

    const fastConstant = 2 / (fast + 1)
    const slowConstant = 2 / (slow + 1)
    let seed: number[] = []
    let history: number[] = []
    let previousKama: number | null = null

    for (let index = 0; index < bars.length; index++) {
      const close = bars[index]!.close
      if (!Number.isFinite(close)) {
        seed = []
        history = []
        previousKama = null
        continue
      }
      if (previousKama === null) {
        seed.push(close)
        if (seed.length < length) continue
        let sum = 0
        for (const value of seed) {
          sum += value
          if (!Number.isFinite(sum)) break
        }
        const average = sum / length
        if (!Number.isFinite(sum) || !Number.isFinite(average)) {
          seed = []
          continue
        }
        previousKama = average
        history = [...seed]
        seed = []
        output[index] = average
        continue
      }

      const direction = Math.abs(close - history[0]!)
      let volatility = 0
      let valid = Number.isFinite(direction)
      for (let offset = 1; valid && offset < history.length; offset++) {
        volatility += Math.abs(history[offset]! - history[offset - 1]!)
        if (!Number.isFinite(volatility)) valid = false
      }
      if (valid) {
        volatility += Math.abs(close - history[history.length - 1]!)
        valid = Number.isFinite(volatility)
      }
      if (!valid) {
        previousKama = null
        history = []
        seed = []
        continue
      }
      const efficiency =
        volatility === 0 ? 0 : Math.min(1, direction / volatility)
      const interpolated =
        efficiency * (fastConstant - slowConstant) + slowConstant
      const smoothingConstant = interpolated * interpolated
      const adjustment = smoothingConstant * (close - previousKama)
      const next: number = previousKama + adjustment
      if (
        !Number.isFinite(efficiency) ||
        !Number.isFinite(interpolated) ||
        !Number.isFinite(smoothingConstant) ||
        !Number.isFinite(adjustment) ||
        !Number.isFinite(next)
      ) {
        previousKama = null
        history = []
        seed = []
        continue
      }
      previousKama = next
      output[index] = next
      history.push(close)
      if (history.length > length) history.shift()
    }
    return points(bars, { kama: output })
  },
}

export const VOLUME_WEIGHTED_MOVING_AVERAGE: IndicatorDefinition = {
  id: 'vwma',
  name: 'Volume Weighted Moving Average',
  shortName: 'VWMA',
  pane: 'overlay',
  inputs: [integerInput('period', 'Length', 20)],
  plots: [{ id: 'vwma', name: 'VWMA', type: 'line', color: '#26a69a' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 20)
    const output: (number | null)[] = Array(bars.length).fill(null)
    for (let index = length - 1; index < bars.length; index++) {
      let weightedClose = 0
      let totalVolume = 0
      let valid = true
      for (let offset = index - length + 1; offset <= index; offset++) {
        const bar = bars[offset]!
        if (
          !Number.isFinite(bar.close) ||
          !Number.isFinite(bar.volume) ||
          bar.volume < 0
        ) {
          valid = false
          break
        }
        const contribution = bar.close * bar.volume
        weightedClose += contribution
        totalVolume += bar.volume
        if (
          !Number.isFinite(contribution) ||
          !Number.isFinite(weightedClose) ||
          !Number.isFinite(totalVolume)
        ) {
          valid = false
          break
        }
      }
      if (!valid || totalVolume === 0) continue
      const average = weightedClose / totalVolume
      if (Number.isFinite(average)) output[index] = average
    }
    return points(bars, { vwma: output })
  },
}

export const VWAP: IndicatorDefinition = {
  id: 'vwap',
  name: 'VWAP',
  shortName: 'VWAP',
  pane: 'overlay',
  inputs: [],
  plots: [{ id: 'vwap', name: 'VWAP', type: 'line', color: '#ff9800' }],
  calculate(bars, _inputs, context?: IndicatorCalculationContext) {
    const output: (number | null)[] = Array(bars.length).fill(null)
    let currentDate: string | null = null
    let weightedPrice = 0
    let totalVolume = 0
    let overflowed = false
    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      const sessionKey = vwapSessionKey(bar.time, context)
      if (sessionKey === null) continue
      if (sessionKey !== currentDate) {
        currentDate = sessionKey
        weightedPrice = 0
        totalVolume = 0
        overflowed = false
      }
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        bar.high < bar.low ||
        bar.close < bar.low ||
        bar.close > bar.high ||
        !Number.isFinite(bar.volume) ||
        bar.volume < 0
      )
        continue
      if (overflowed) continue
      if (bar.volume === 0) {
        if (totalVolume > 0) output[index] = weightedPrice / totalVolume
        continue
      }
      const typicalPrice = bar.high / 3 + bar.low / 3 + bar.close / 3
      const contribution = typicalPrice * bar.volume
      const nextWeightedPrice = weightedPrice + contribution
      const nextTotalVolume = totalVolume + bar.volume
      if (
        !Number.isFinite(typicalPrice) ||
        !Number.isFinite(contribution) ||
        !Number.isFinite(nextWeightedPrice) ||
        !Number.isFinite(nextTotalVolume)
      ) {
        overflowed = true
        continue
      }
      weightedPrice = nextWeightedPrice
      totalVolume = nextTotalVolume
      const vwap = weightedPrice / totalVolume
      if (Number.isFinite(vwap)) output[index] = vwap
      else overflowed = true
    }
    return points(bars, { vwap: output })
  },
}

const pivotPointsStandardPlots = [
  { id: 'pivot', name: 'P', type: 'line', color: '#ff9800' },
  { id: 'r1', name: 'R1', type: 'line', color: '#4caf50' },
  { id: 's1', name: 'S1', type: 'line', color: '#f44336' },
  { id: 'r2', name: 'R2', type: 'line', color: '#4caf50' },
  { id: 's2', name: 'S2', type: 'line', color: '#f44336' },
  { id: 'r3', name: 'R3', type: 'line', color: '#4caf50' },
  { id: 's3', name: 'S3', type: 'line', color: '#f44336' },
] as const

export const PIVOT_POINTS_STANDARD: IndicatorDefinition = {
  id: 'pivotPointsStandard',
  name: 'Pivot Points Standard',
  shortName: 'Pivots',
  pane: 'overlay',
  inputs: [],
  plots: pivotPointsStandardPlots,
  calculate(source, _inputs, context) {
    const output = Object.fromEntries(
      pivotPointsStandardPlots.map((plot) => [
        plot.id,
        Array(source.length).fill(null),
      ]),
    ) as Record<string, (number | null)[]>
    let currentDate: string | null = null
    let currentHigh = Number.NEGATIVE_INFINITY
    let currentLow = Number.POSITIVE_INFINITY
    let currentClose: number | null = null
    let active: Record<string, number> | null = null

    const finishDay = () => {
      if (currentClose === null) return null
      const pivot = (currentHigh + currentLow + currentClose) / 3
      const range = currentHigh - currentLow
      const levels = {
        pivot,
        r1: 2 * pivot - currentLow,
        s1: 2 * pivot - currentHigh,
        r2: pivot + range,
        s2: pivot - range,
        r3: currentHigh + 2 * (pivot - currentLow),
        s3: currentLow - 2 * (currentHigh - pivot),
      }
      return Object.values(levels).every(Number.isFinite) ? levels : null
    }
    const resetDay = () => {
      currentHigh = Number.NEGATIVE_INFINITY
      currentLow = Number.POSITIVE_INFINITY
      currentClose = null
    }

    for (let index = 0; index < source.length; index++) {
      const bar = source[index]!
      const date = exchangeDateKey(bar.time, context?.timeZone)
      if (date === null) continue
      if (currentDate === null) currentDate = date
      else if (date !== currentDate) {
        if (currentClose !== null) active = finishDay()
        currentDate = date
        resetDay()
      }

      if (active)
        for (const [plot, value] of Object.entries(active))
          output[plot]![index] = value

      if (
        Number.isFinite(bar.high) &&
        Number.isFinite(bar.low) &&
        Number.isFinite(bar.close) &&
        bar.high >= bar.low
      ) {
        currentHigh = Math.max(currentHigh, bar.high)
        currentLow = Math.min(currentLow, bar.low)
        currentClose = bar.close
      }
    }
    return points(source, output)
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

export const TRUE_STRENGTH_INDEX: IndicatorDefinition = {
  id: 'trueStrengthIndex',
  name: 'True Strength Index',
  shortName: 'TSI',
  pane: 'separate',
  inputs: [
    integerInput('long', 'Long length', 25),
    integerInput('short', 'Short length', 13),
    integerInput('signal', 'Signal length', 7),
  ],
  plots: [
    { id: 'tsi', name: 'TSI', type: 'line', color: '#2962ff' },
    { id: 'signal', name: 'Signal', type: 'line', color: '#ff6d00' },
  ],
  calculate(bars, inputs) {
    const longLength = period(inputs, 'long', 25)
    const shortLength = period(inputs, 'short', 13)
    const momentum: (number | null)[] = Array(bars.length).fill(null)
    let previousClose: number | null = null
    for (let index = 0; index < bars.length; index++) {
      const close = bars[index]!.close
      if (!Number.isFinite(close)) {
        previousClose = null
        continue
      }
      if (previousClose !== null) {
        const change = close - previousClose
        if (Number.isFinite(change)) momentum[index] = change
      }
      previousClose = close
    }
    const smoothedMomentum = ema(ema(momentum, longLength), shortLength)
    const absoluteMomentum = momentum.map((value) =>
      value === null ? null : Math.abs(value),
    )
    const smoothedAbsolute = ema(ema(absoluteMomentum, longLength), shortLength)
    const tsi: (number | null)[] = Array(bars.length).fill(null)
    for (let index = 0; index < bars.length; index++) {
      const numerator = smoothedMomentum[index]
      const denominator = smoothedAbsolute[index]
      if (
        numerator === null ||
        denominator === null ||
        !Number.isFinite(numerator) ||
        !Number.isFinite(denominator)
      )
        continue
      if (denominator === 0) {
        tsi[index] = 0
        continue
      }
      const ratio = (100 * numerator) / denominator
      if (Number.isFinite(ratio))
        tsi[index] = Math.max(-100, Math.min(100, ratio))
    }
    const signal = ema(tsi, period(inputs, 'signal', 7)).map((value) =>
      value !== null && Number.isFinite(value) ? value : null,
    )
    return points(bars, { tsi, signal })
  },
}

export const ULTIMATE_OSCILLATOR: IndicatorDefinition = {
  id: 'ultimateOscillator',
  name: 'Ultimate Oscillator',
  shortName: 'UO',
  pane: 'separate',
  inputs: [
    integerInput('shortPeriod', 'Short length', 7),
    integerInput('mediumPeriod', 'Medium length', 14),
    integerInput('longPeriod', 'Long length', 28),
  ],
  plots: [
    { id: 'ultimateOscillator', name: 'UO', type: 'line', color: '#2962ff' },
  ],
  calculate(bars, inputs) {
    const periods = [
      period(inputs, 'shortPeriod', 7),
      period(inputs, 'mediumPeriod', 14),
      period(inputs, 'longPeriod', 28),
    ]
    const buyingPressure: (number | null)[] = Array(bars.length).fill(null)
    const trueRange: (number | null)[] = Array(bars.length).fill(null)
    let previousClose: number | null = null
    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        bar.high < bar.low ||
        bar.close < bar.low ||
        bar.close > bar.high
      ) {
        previousClose = null
        continue
      }
      const prior = previousClose ?? bar.close
      const floor = Math.min(bar.low, prior)
      const ceiling = Math.max(bar.high, prior)
      const pressure = bar.close - floor
      const range = ceiling - floor
      previousClose = bar.close
      if (
        Number.isFinite(pressure) &&
        Number.isFinite(range) &&
        pressure >= 0 &&
        range >= 0
      ) {
        buyingPressure[index] = pressure
        trueRange[index] = range
      } else {
        previousClose = null
      }
    }

    const averageRatio = (index: number, length: number): number | null => {
      const start = index - length + 1
      if (start < 0) return null
      let pressureSum = 0
      let rangeSum = 0
      for (let offset = start; offset <= index; offset++) {
        const pressure = buyingPressure[offset]
        const range = trueRange[offset]
        if (pressure === null || range === null) return null
        pressureSum += pressure
        rangeSum += range
        if (!Number.isFinite(pressureSum) || !Number.isFinite(rangeSum))
          return null
      }
      if (rangeSum === 0) return 0
      const ratio = pressureSum / rangeSum
      return Number.isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : null
    }

    const output: (number | null)[] = Array(bars.length).fill(null)
    for (let index = 0; index < bars.length; index++) {
      const short = averageRatio(index, periods[0])
      const medium = averageRatio(index, periods[1])
      const long = averageRatio(index, periods[2])
      if (short === null || medium === null || long === null) continue
      const value = (100 * (4 * short + 2 * medium + long)) / 7
      if (Number.isFinite(value))
        output[index] = Math.max(0, Math.min(100, value))
    }
    return points(bars, { ultimateOscillator: output })
  },
}

export const CHANDE_MOMENTUM_OSCILLATOR: IndicatorDefinition = {
  id: 'chandeMomentumOscillator',
  name: 'Chande Momentum Oscillator',
  shortName: 'CMO',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 14)],
  plots: [{ id: 'cmo', name: 'CMO', type: 'line', color: '#2962ff' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 14)
    const changes: (number | null)[] = Array(bars.length).fill(null)
    let previousClose: number | null = null
    for (let index = 0; index < bars.length; index++) {
      const close = bars[index]!.close
      if (!Number.isFinite(close)) {
        previousClose = null
        continue
      }
      if (previousClose !== null) {
        const change = close - previousClose
        if (Number.isFinite(change)) changes[index] = change
      }
      previousClose = close
    }

    const output: (number | null)[] = Array(bars.length).fill(null)
    for (let index = length; index < bars.length; index++) {
      let gains = 0
      let losses = 0
      let valid = true
      for (let offset = index - length + 1; offset <= index; offset++) {
        const change = changes[offset]
        if (change === null || !Number.isFinite(change)) {
          valid = false
          break
        }
        gains += Math.max(0, change)
        losses += Math.max(0, -change)
        if (!Number.isFinite(gains) || !Number.isFinite(losses)) {
          valid = false
          break
        }
      }
      if (!valid) continue
      const total = gains + losses
      const value = total === 0 ? 0 : (100 * (gains - losses)) / total
      if (Number.isFinite(value))
        output[index] = Math.max(-100, Math.min(100, value))
    }
    return points(bars, { cmo: output })
  },
}

export const CHOPPINESS_INDEX: IndicatorDefinition = {
  id: 'choppinessIndex',
  name: 'Choppiness Index',
  shortName: 'CHOP',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 14, 2)],
  plots: [{ id: 'choppiness', name: 'CHOP', type: 'line', color: '#2962ff' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 14)
    const validPeriod = Math.max(2, length)
    const ranges: (number | null)[] = Array(bars.length).fill(null)
    let previousClose: number | null = null
    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        bar.high < bar.low ||
        bar.close < bar.low ||
        bar.close > bar.high
      ) {
        previousClose = null
        continue
      }
      const prior = previousClose ?? bar.close
      const range = Math.max(bar.high, prior) - Math.min(bar.low, prior)
      if (!Number.isFinite(range) || range < 0) {
        previousClose = null
        continue
      }
      ranges[index] = range
      previousClose = bar.close
    }

    const output: (number | null)[] = Array(bars.length).fill(null)
    const divisor = Math.log10(validPeriod)
    for (let index = validPeriod - 1; index < bars.length; index++) {
      let rangeSum = 0
      let highest = -Infinity
      let lowest = Infinity
      let valid = true
      for (let offset = index - validPeriod + 1; offset <= index; offset++) {
        const bar = bars[offset]!
        const range = ranges[offset]
        if (range === null) {
          valid = false
          break
        }
        rangeSum += range
        highest = Math.max(highest, bar.high)
        lowest = Math.min(lowest, bar.low)
        if (!Number.isFinite(rangeSum)) {
          valid = false
          break
        }
      }
      if (!valid) continue
      const priceSpan = highest - lowest
      if (
        !Number.isFinite(priceSpan) ||
        priceSpan <= 0 ||
        !Number.isFinite(rangeSum) ||
        rangeSum <= 0 ||
        !Number.isFinite(divisor) ||
        divisor <= 0
      )
        continue
      const ratio = rangeSum / priceSpan
      if (!Number.isFinite(ratio) || ratio <= 0) continue
      const value = (100 * Math.log10(ratio)) / divisor
      if (Number.isFinite(value))
        output[index] = Math.max(0, Math.min(100, value))
    }
    return points(bars, { choppiness: output })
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

export const PERCENTAGE_PRICE_OSCILLATOR: IndicatorDefinition = {
  id: 'ppo',
  name: 'Percentage Price Oscillator',
  shortName: 'PPO',
  pane: 'separate',
  inputs: [
    integerInput('fast', 'Fast length', 12),
    integerInput('slow', 'Slow length', 26),
    integerInput('signal', 'Signal length', 9),
  ],
  plots: [
    { id: 'ppo', name: 'PPO', type: 'line', color: '#2962ff' },
    { id: 'signal', name: 'Signal', type: 'line', color: '#ff6d00' },
    { id: 'histogram', name: 'Histogram', type: 'histogram', color: '#26a69a' },
  ],
  calculate(bars, inputs) {
    let fast = period(inputs, 'fast', 12)
    let slow = period(inputs, 'slow', 26)
    if (fast > slow) [fast, slow] = [slow, fast]
    const fastValues = ema(closes(bars), fast)
    const slowValues = ema(closes(bars), slow)
    const ppo: (number | null)[] = Array(bars.length).fill(null)
    for (let index = 0; index < bars.length; index++) {
      const fastValue = fastValues[index]
      const slowValue = slowValues[index]
      if (
        fastValue === null ||
        slowValue === null ||
        !Number.isFinite(fastValue) ||
        !Number.isFinite(slowValue) ||
        slowValue === 0
      )
        continue
      const difference = fastValue - slowValue
      const ratio = (100 * difference) / slowValue
      if (Number.isFinite(difference) && Number.isFinite(ratio))
        ppo[index] = ratio
    }
    const rawSignal = ema(ppo, period(inputs, 'signal', 9))
    const signal = rawSignal.map((value) =>
      value !== null && Number.isFinite(value) ? value : null,
    )
    const histogram = ppo.map((value, index) => {
      if (value === null || signal[index] === null) return null
      const difference = value - signal[index]!
      return Number.isFinite(difference) ? difference : null
    })
    return points(bars, { ppo, signal, histogram })
  },
}

export const TRIX: IndicatorDefinition = {
  id: 'trix',
  name: 'TRIX',
  shortName: 'TRIX',
  pane: 'separate',
  inputs: [
    integerInput('period', 'Length', 18),
    integerInput('signal', 'Signal length', 9),
  ],
  plots: [
    { id: 'trix', name: 'TRIX', type: 'line', color: '#2962ff' },
    { id: 'signal', name: 'Signal', type: 'line', color: '#ff6d00' },
  ],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 18)
    const close = closes(bars)
    const first = ema(close, length).map((value) =>
      value !== null && Number.isFinite(value) ? value : null,
    )
    const second = ema(first, length).map((value) =>
      value !== null && Number.isFinite(value) ? value : null,
    )
    const triple = ema(second, length).map((value) =>
      value !== null && Number.isFinite(value) ? value : null,
    )
    const trix: (number | null)[] = Array(bars.length).fill(null)
    for (let index = 1; index < bars.length; index++) {
      const previous = triple[index - 1]
      const current = triple[index]
      if (
        previous === null ||
        current === null ||
        previous === 0 ||
        !Number.isFinite(previous) ||
        !Number.isFinite(current)
      )
        continue
      const change = current - previous
      const rate = (100 * change) / previous
      if (Number.isFinite(change) && Number.isFinite(rate)) trix[index] = rate
    }
    const signal = ema(trix, period(inputs, 'signal', 9)).map((value) =>
      value !== null && Number.isFinite(value) ? value : null,
    )
    return points(bars, { trix, signal })
  },
}

export const AWESOME_OSCILLATOR: IndicatorDefinition = {
  id: 'awesomeOscillator',
  name: 'Awesome Oscillator',
  shortName: 'AO',
  pane: 'separate',
  inputs: [
    integerInput('fast', 'Fast length', 5),
    integerInput('slow', 'Slow length', 34),
  ],
  plots: [{ id: 'ao', name: 'AO', type: 'histogram', color: '#26a69a' }],
  calculate(bars, inputs) {
    const fast = period(inputs, 'fast', 5)
    const slow = period(inputs, 'slow', 34)
    const output: (number | null)[] = Array(bars.length).fill(null)
    if (fast >= slow) return points(bars, { ao: output })
    const medianPrices: (number | null)[] = bars.map((bar) => {
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        bar.high < bar.low
      )
        return null
      const median = bar.high / 2 + bar.low / 2
      return Number.isFinite(median) ? median : null
    })

    for (let index = slow - 1; index < bars.length; index++) {
      let fastSum = 0
      let slowSum = 0
      let valid = true
      for (let offset = index - slow + 1; offset <= index; offset++) {
        const median = medianPrices[offset]
        if (median === null) {
          valid = false
          break
        }
        slowSum += median
        if (offset >= index - fast + 1) fastSum += median
        if (!Number.isFinite(slowSum) || !Number.isFinite(fastSum)) {
          valid = false
          break
        }
      }
      if (!valid) continue
      const value = fastSum / fast - slowSum / slow
      if (Number.isFinite(value)) output[index] = value
    }
    return points(bars, { ao: output })
  },
}

export const CHAIKIN_OSCILLATOR: IndicatorDefinition = {
  id: 'chaikinOscillator',
  name: 'Chaikin Oscillator',
  shortName: 'Chaikin',
  pane: 'separate',
  inputs: [
    integerInput('fast', 'Fast length', 3),
    integerInput('slow', 'Slow length', 10),
  ],
  plots: [{ id: 'chaikin', name: 'Chaikin', type: 'line', color: '#ff6d00' }],
  calculate(bars, inputs) {
    let fast = period(inputs, 'fast', 3)
    let slow = period(inputs, 'slow', 10)
    if (fast > slow) [fast, slow] = [slow, fast]
    const adl = ACCUMULATION_DISTRIBUTION.calculate(bars, {}).map(
      (point) => point.values.adl ?? null,
    )
    const fastValues = ema(adl, fast)
    const slowValues = ema(adl, slow)
    const chaikin: (number | null)[] = Array(bars.length).fill(null)
    for (let index = 0; index < bars.length; index++) {
      const fastValue = fastValues[index]
      const slowValue = slowValues[index]
      if (fastValue === null || slowValue === null) continue
      const difference = fastValue - slowValue
      if (Number.isFinite(difference)) chaikin[index] = difference
    }
    return points(bars, { chaikin })
  },
}

export const CHAIKIN_VOLATILITY: IndicatorDefinition = {
  id: 'chaikinVolatility',
  name: 'Chaikin Volatility',
  shortName: 'Chaikin Vol',
  pane: 'separate',
  inputs: [
    integerInput('length', 'Length', 10),
    integerInput('rocLength', 'ROC length', 10),
  ],
  plots: [
    {
      id: 'chaikinVolatility',
      name: 'Chaikin Volatility',
      type: 'line',
      color: '#7e57c2',
    },
  ],
  calculate(source, inputs) {
    const length = period(inputs, 'length', 10)
    const rocLength = period(inputs, 'rocLength', 10)
    const ranges = source.map((bar) => {
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        bar.high < bar.low
      )
        return null
      const range = bar.high - bar.low
      return Number.isFinite(range) && range <= Number.MAX_VALUE / length
        ? range
        : null
    })
    const rangeEma = ema(ranges, length).map((value) =>
      value !== null && Number.isFinite(value) ? value : null,
    )
    const output: (number | null)[] = Array(source.length).fill(null)
    for (let index = rocLength; index < source.length; index++) {
      const previousIndex = index - rocLength
      const window = rangeEma.slice(previousIndex, index + 1)
      if (
        !window.every(
          (value) => typeof value === 'number' && Number.isFinite(value),
        )
      )
        continue
      const previous = rangeEma[previousIndex]!
      const current = rangeEma[index]!
      if (previous === 0) continue
      const difference = current - previous
      const value = (100 * difference) / previous
      if (Number.isFinite(difference) && Number.isFinite(value))
        output[index] = value
    }
    return points(source, { chaikinVolatility: output })
  },
}

export const CHAIKIN_MONEY_FLOW: IndicatorDefinition = {
  id: 'chaikinMoneyFlow',
  name: 'Chaikin Money Flow',
  shortName: 'CMF',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 20)],
  plots: [{ id: 'cmf', name: 'CMF', type: 'line', color: '#26a69a' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 20)
    const output: (number | null)[] = Array(bars.length).fill(null)
    for (let index = length - 1; index < bars.length; index++) {
      let moneyFlowVolume = 0
      let totalVolume = 0
      let valid = true
      for (let offset = index - length + 1; offset <= index; offset++) {
        const bar = bars[offset]!
        if (
          !Number.isFinite(bar.high) ||
          !Number.isFinite(bar.low) ||
          !Number.isFinite(bar.close) ||
          !Number.isFinite(bar.volume) ||
          bar.volume < 0 ||
          bar.high < bar.low ||
          bar.close < bar.low ||
          bar.close > bar.high
        ) {
          valid = false
          break
        }
        const range = bar.high - bar.low
        const multiplier =
          range === 0
            ? 0
            : (bar.close - bar.low - (bar.high - bar.close)) / range
        const flow = multiplier * bar.volume
        moneyFlowVolume += flow
        totalVolume += bar.volume
        if (
          !Number.isFinite(range) ||
          !Number.isFinite(multiplier) ||
          !Number.isFinite(flow) ||
          !Number.isFinite(moneyFlowVolume) ||
          !Number.isFinite(totalVolume)
        ) {
          valid = false
          break
        }
      }
      if (!valid || totalVolume <= 0) continue
      const ratio = moneyFlowVolume / totalVolume
      if (Number.isFinite(ratio)) output[index] = ratio
    }
    return points(bars, { cmf: output })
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

export const BOLLINGER_PERCENT_B: IndicatorDefinition = {
  id: 'bollingerPercentB',
  name: 'Bollinger %B',
  shortName: '%B',
  pane: 'separate',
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
  plots: [{ id: 'percentB', name: '%B', type: 'line', color: '#2962ff' }],
  calculate(bars, inputs) {
    const values = closes(bars)
    const length = period(inputs, 'period', 20)
    const deviation = Number.isFinite(inputs.deviation)
      ? Math.max(0.1, Math.min(10, inputs.deviation!))
      : 2
    const output: (number | null)[] = Array(values.length).fill(null)
    for (let index = length - 1; index < values.length; index++) {
      const window = values.slice(index - length + 1, index + 1)
      if (!window.every(Number.isFinite)) continue
      let total = 0
      let valid = true
      for (const value of window) {
        total += value
        if (!Number.isFinite(total)) {
          valid = false
          break
        }
      }
      if (!valid) continue
      const mean = total / length
      let varianceTotal = 0
      for (const value of window) {
        const difference = value - mean
        const square = difference * difference
        varianceTotal += square
        if (
          !Number.isFinite(difference) ||
          !Number.isFinite(square) ||
          !Number.isFinite(varianceTotal)
        ) {
          valid = false
          break
        }
      }
      if (!valid) continue
      const standardDeviation = Math.sqrt(varianceTotal / length)
      const spread = deviation * standardDeviation
      const lowerBand = mean - spread
      const upperBand = mean + spread
      const width = upperBand - lowerBand
      if (
        !Number.isFinite(mean) ||
        !Number.isFinite(standardDeviation) ||
        !Number.isFinite(spread) ||
        !Number.isFinite(lowerBand) ||
        !Number.isFinite(upperBand) ||
        !Number.isFinite(width)
      )
        continue
      if (width === 0) {
        output[index] = 0.5
        continue
      }
      const distance = window[window.length - 1]! - lowerBand
      const percentB = distance / width
      if (Number.isFinite(distance) && Number.isFinite(percentB))
        output[index] = percentB
    }
    return points(bars, { percentB: output })
  },
}

export const BOLLINGER_BANDWIDTH: IndicatorDefinition = {
  id: 'bollingerBandwidth',
  name: 'Bollinger Bandwidth',
  shortName: 'BBW',
  pane: 'separate',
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
    { id: 'bandwidth', name: 'Bandwidth', type: 'line', color: '#2962ff' },
  ],
  calculate(bars, inputs) {
    const values = closes(bars)
    const length = period(inputs, 'period', 20)
    const deviation = Number.isFinite(inputs.deviation)
      ? Math.max(0.1, Math.min(10, inputs.deviation!))
      : 2
    const output: (number | null)[] = Array(values.length).fill(null)
    for (let index = length - 1; index < values.length; index++) {
      const window = values.slice(index - length + 1, index + 1)
      if (!window.every(Number.isFinite)) continue
      let total = 0
      let valid = true
      for (const value of window) {
        total += value
        if (!Number.isFinite(total)) {
          valid = false
          break
        }
      }
      if (!valid) continue
      const middle = total / length
      if (!Number.isFinite(middle) || middle === 0) continue
      let varianceTotal = 0
      for (const value of window) {
        const difference = value - middle
        const square = difference * difference
        varianceTotal += square
        if (
          !Number.isFinite(difference) ||
          !Number.isFinite(square) ||
          !Number.isFinite(varianceTotal)
        ) {
          valid = false
          break
        }
      }
      if (!valid) continue
      const variance = varianceTotal / length
      const standardDeviation = Math.sqrt(variance)
      const spread = deviation * standardDeviation
      const width = 2 * spread
      const bandwidth = (100 * width) / middle
      if (
        Number.isFinite(variance) &&
        Number.isFinite(standardDeviation) &&
        Number.isFinite(spread) &&
        Number.isFinite(width) &&
        Number.isFinite(bandwidth)
      )
        output[index] = bandwidth
    }
    return points(bars, { bandwidth: output })
  },
}

export const DONCHIAN_CHANNELS: IndicatorDefinition = {
  id: 'donchianChannels',
  name: 'Donchian Channels',
  shortName: 'DC',
  pane: 'overlay',
  inputs: [integerInput('period', 'Length', 20)],
  plots: [
    { id: 'upper', name: 'Upper', type: 'line', color: '#ff6d00' },
    { id: 'middle', name: 'Midpoint', type: 'line', color: '#2962ff' },
    { id: 'lower', name: 'Lower', type: 'line', color: '#ab47bc' },
  ],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 20)
    const upper: (number | null)[] = Array(bars.length).fill(null)
    const middle: (number | null)[] = Array(bars.length).fill(null)
    const lower: (number | null)[] = Array(bars.length).fill(null)
    for (let index = length - 1; index < bars.length; index++) {
      const window = bars.slice(index - length + 1, index + 1)
      if (
        !window.every(
          (bar) =>
            Number.isFinite(bar.high) &&
            Number.isFinite(bar.low) &&
            bar.high >= bar.low,
        )
      )
        continue
      const highest = Math.max(...window.map((bar) => bar.high))
      const lowest = Math.min(...window.map((bar) => bar.low))
      const midpoint = lowest + (highest - lowest) / 2
      if (
        Number.isFinite(highest) &&
        Number.isFinite(lowest) &&
        Number.isFinite(midpoint)
      ) {
        upper[index] = highest
        middle[index] = midpoint
        lower[index] = lowest
      }
    }
    return points(bars, { upper, middle, lower })
  },
}

export const ICHIMOKU_CLOUD: IndicatorDefinition = {
  id: 'ichimokuCloud',
  name: 'Ichimoku Cloud',
  shortName: 'Ichimoku',
  pane: 'overlay',
  inputs: [
    integerInput('conversionLength', 'Conversion length', 9),
    integerInput('baseLength', 'Base length', 26),
    integerInput('spanBLength', 'Span B length', 52),
    integerInput('displacement', 'Displacement', 26),
  ],
  plots: [
    { id: 'tenkan', name: 'Tenkan-sen', type: 'line', color: '#2962ff' },
    { id: 'kijun', name: 'Kijun-sen', type: 'line', color: '#f23645' },
    { id: 'spanA', name: 'Senkou Span A', type: 'line', color: '#089981' },
    { id: 'spanB', name: 'Senkou Span B', type: 'line', color: '#f23645' },
    { id: 'chikou', name: 'Chikou Span', type: 'line', color: '#8e24aa' },
  ],
  calculate(bars, inputs) {
    const conversionLength = period(inputs, 'conversionLength', 9)
    const baseLength = period(inputs, 'baseLength', 26)
    const spanBLength = period(inputs, 'spanBLength', 52)
    const tenkan: (number | null)[] = Array(bars.length).fill(null)
    const kijun: (number | null)[] = Array(bars.length).fill(null)
    const spanA: (number | null)[] = Array(bars.length).fill(null)
    const spanB: (number | null)[] = Array(bars.length).fill(null)
    const chikou: (number | null)[] = Array(bars.length).fill(null)
    const midpoint = (index: number, length: number): number | null => {
      if (index < length - 1) return null
      const window = bars.slice(index - length + 1, index + 1)
      if (
        !window.every(
          (bar) =>
            Number.isFinite(bar.high) &&
            Number.isFinite(bar.low) &&
            bar.high >= bar.low,
        )
      )
        return null
      const highest = Math.max(...window.map((bar) => bar.high))
      const lowest = Math.min(...window.map((bar) => bar.low))
      const value = lowest + (highest - lowest) / 2
      return Number.isFinite(value) ? value : null
    }
    for (let index = 0; index < bars.length; index++) {
      tenkan[index] = midpoint(index, conversionLength)
      kijun[index] = midpoint(index, baseLength)
      spanB[index] = midpoint(index, spanBLength)
      const conversion = tenkan[index]
      const base = kijun[index]
      if (conversion !== null && base !== null)
        spanA[index] = conversion + (base - conversion) / 2
      const close = bars[index]!.close
      if (Number.isFinite(close)) chikou[index] = close
    }
    return points(bars, { tenkan, kijun, spanA, spanB, chikou })
  },
}

export const VOLUME_PROFILE_VISIBLE_RANGE: IndicatorDefinition = {
  id: 'volumeProfileVisibleRange',
  name: 'Volume Profile, Visible Range',
  shortName: 'VPVR',
  pane: 'overlay',
  inputs: [
    integerInput('rows', 'Rows', 24, 8, 100),
    integerInput('valueAreaPercent', 'Value Area (%)', 70, 1, 100),
  ],
  plots: [{ id: 'profile', name: 'Profile', type: 'line', color: '#607d8b' }],
  calculate(bars) {
    return points(bars, { profile: Array(bars.length).fill(null) })
  },
}

export const VOLUME: IndicatorDefinition = {
  id: 'volume',
  name: 'Volume',
  shortName: 'Volume',
  pane: 'separate',
  inputs: [],
  plots: [
    { id: 'upVolume', name: 'Up volume', type: 'histogram', color: '#089981' },
    {
      id: 'downVolume',
      name: 'Down volume',
      type: 'histogram',
      color: '#f23645',
    },
  ],
  calculate(source) {
    const upVolume: (number | null)[] = Array(source.length).fill(null)
    const downVolume: (number | null)[] = Array(source.length).fill(null)
    for (let index = 0; index < source.length; index++) {
      const bar = source[index]!
      if (
        !Number.isFinite(bar.volume) ||
        bar.volume < 0 ||
        !Number.isFinite(bar.open) ||
        !Number.isFinite(bar.close)
      )
        continue
      if (bar.close >= bar.open) upVolume[index] = bar.volume
      else downVolume[index] = bar.volume
    }
    return points(source, { upVolume, downVolume })
  },
}

function simpleMovingAverageNullable(
  values: readonly (number | null)[],
  length: number,
): (number | null)[] {
  const output: (number | null)[] = Array(values.length).fill(null)
  if (!Number.isInteger(length) || length < 1) return output
  let sum = 0
  let invalid = 0
  for (let index = 0; index < values.length; index++) {
    const current = values[index]
    if (current === null || current === undefined || !Number.isFinite(current))
      invalid++
    else sum += current
    if (index >= length) {
      const expired = values[index - length]
      if (
        expired === null ||
        expired === undefined ||
        !Number.isFinite(expired)
      )
        invalid--
      else sum -= expired
    }
    if (index >= length - 1 && invalid === 0) {
      const average = sum / length
      if (Number.isFinite(average)) output[index] = average
    }
  }
  return output
}

export const STOCHASTIC: IndicatorDefinition = {
  id: 'stochastic',
  name: 'Stochastic Oscillator',
  shortName: 'Stoch',
  pane: 'separate',
  inputs: [
    integerInput('lookback', 'Lookback', 14),
    integerInput('kSmoothing', '%K smoothing', 3),
    integerInput('dSmoothing', '%D smoothing', 3),
  ],
  plots: [
    { id: 'k', name: '%K', type: 'line', color: '#2962ff' },
    { id: 'd', name: '%D', type: 'line', color: '#ff6d00' },
  ],
  calculate(source, inputs) {
    const lookback = period(inputs, 'lookback', 14)
    const kSmoothing = period(inputs, 'kSmoothing', 3)
    const dSmoothing = period(inputs, 'dSmoothing', 3)
    const rawK: (number | null)[] = Array(source.length).fill(null)
    for (let index = lookback - 1; index < source.length; index++) {
      const window = source.slice(index - lookback + 1, index + 1)
      if (
        !window.every(
          (bar) =>
            Number.isFinite(bar.high) &&
            Number.isFinite(bar.low) &&
            Number.isFinite(bar.close),
        )
      )
        continue
      const highest = Math.max(...window.map((bar) => bar.high))
      const lowest = Math.min(...window.map((bar) => bar.low))
      const range = highest - lowest
      const raw =
        range === 0 ? 50 : (100 * (source[index]!.close - lowest)) / range
      if (Number.isFinite(raw)) rawK[index] = Math.max(0, Math.min(100, raw))
    }
    const k = simpleMovingAverageNullable(rawK, kSmoothing)
    const d = simpleMovingAverageNullable(k, dSmoothing)
    return points(source, { k, d })
  },
}

export const STOCHASTIC_RSI: IndicatorDefinition = {
  id: 'stochasticRsi',
  name: 'Stochastic RSI',
  shortName: 'Stoch RSI',
  pane: 'separate',
  inputs: [
    integerInput('rsiLength', 'RSI length', 14),
    integerInput('stochLength', 'Stochastic length', 14),
    integerInput('kSmoothing', '%K smoothing', 3),
    integerInput('dSmoothing', '%D smoothing', 3),
  ],
  plots: [
    { id: 'k', name: '%K', type: 'line', color: '#2962ff' },
    { id: 'd', name: '%D', type: 'line', color: '#ff6d00' },
  ],
  calculate(source, inputs) {
    const rsiLength = period(inputs, 'rsiLength', 14)
    const stochLength = period(inputs, 'stochLength', 14)
    const kSmoothing = period(inputs, 'kSmoothing', 3)
    const dSmoothing = period(inputs, 'dSmoothing', 3)
    const rsi = RSI.calculate(source, { period: rsiLength }).map(
      (point) => point.values.rsi ?? null,
    )
    const rawK: (number | null)[] = Array(source.length).fill(null)
    for (let index = stochLength - 1; index < source.length; index++) {
      const window = rsi.slice(index - stochLength + 1, index + 1)
      if (
        !window.every(
          (value) => typeof value === 'number' && Number.isFinite(value),
        )
      )
        continue
      const finite = window as number[]
      const lowest = Math.min(...finite)
      const highest = Math.max(...finite)
      const range = highest - lowest
      if (!Number.isFinite(range)) continue
      const current = rsi[index] as number
      const value = range === 0 ? 50 : (100 * (current - lowest)) / range
      if (Number.isFinite(value))
        rawK[index] = Math.max(0, Math.min(100, value))
    }
    const k = simpleMovingAverageNullable(rawK, kSmoothing)
    const d = simpleMovingAverageNullable(k, dSmoothing)
    return points(source, { k, d })
  },
}

export const WILLIAMS_R: IndicatorDefinition = {
  id: 'williamsR',
  name: 'Williams %R',
  shortName: '%R',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 14)],
  plots: [{ id: 'williamsR', name: '%R', type: 'line', color: '#ab47bc' }],
  calculate(source, inputs) {
    const length = period(inputs, 'period', 14)
    const output: (number | null)[] = Array(source.length).fill(null)
    for (let index = length - 1; index < source.length; index++) {
      const window = source.slice(index - length + 1, index + 1)
      if (
        !window.every(
          (bar) =>
            Number.isFinite(bar.high) &&
            Number.isFinite(bar.low) &&
            Number.isFinite(bar.close) &&
            bar.high >= bar.low,
        )
      )
        continue
      const highest = Math.max(...window.map((bar) => bar.high))
      const lowest = Math.min(...window.map((bar) => bar.low))
      const range = highest - lowest
      if (!Number.isFinite(range)) continue
      if (range === 0) {
        output[index] = -50
        continue
      }
      const raw = (-100 * (highest - source[index]!.close)) / range
      if (Number.isFinite(raw))
        output[index] = raw === 0 ? 0 : Math.max(-100, Math.min(0, raw))
    }
    return points(source, { williamsR: output })
  },
}

export const AROON: IndicatorDefinition = {
  id: 'aroon',
  name: 'Aroon Indicator',
  shortName: 'Aroon',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 25)],
  plots: [
    { id: 'up', name: 'Aroon Up', type: 'line', color: '#2962ff' },
    { id: 'down', name: 'Aroon Down', type: 'line', color: '#ff6d00' },
  ],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 25)
    const up: (number | null)[] = Array(bars.length).fill(null)
    const down: (number | null)[] = Array(bars.length).fill(null)
    for (let index = length; index < bars.length; index++) {
      const window = bars.slice(index - length, index + 1)
      if (
        !window.every(
          (bar) =>
            Number.isFinite(bar.high) &&
            Number.isFinite(bar.low) &&
            bar.high >= bar.low,
        )
      )
        continue
      const highest = Math.max(...window.map((bar) => bar.high))
      const lowest = Math.min(...window.map((bar) => bar.low))
      let highOffset = window.length - 1
      let lowOffset = window.length - 1
      while (window[highOffset]!.high !== highest) highOffset--
      while (window[lowOffset]!.low !== lowest) lowOffset--
      const upValue =
        (100 * (length - (window.length - 1 - highOffset))) / length
      const downValue =
        (100 * (length - (window.length - 1 - lowOffset))) / length
      if (Number.isFinite(upValue) && Number.isFinite(downValue)) {
        up[index] = Math.max(0, Math.min(100, upValue))
        down[index] = Math.max(0, Math.min(100, downValue))
      }
    }
    return points(bars, { up, down })
  },
}

export const AVERAGE_TRUE_RANGE: IndicatorDefinition = {
  id: 'atr',
  name: 'Average True Range',
  shortName: 'ATR',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 14)],
  plots: [{ id: 'atr', name: 'ATR', type: 'line', color: '#ff6d00' }],
  calculate(source, inputs) {
    const length = period(inputs, 'period', 14)
    const output: (number | null)[] = Array(source.length).fill(null)
    let previousClose: number | null = null
    let seed: number[] = []
    let atr: number | null = null

    for (let index = 0; index < source.length; index++) {
      const bar = source[index]!
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        bar.high < bar.low
      ) {
        previousClose = null
        seed = []
        atr = null
        continue
      }

      const range =
        previousClose === null
          ? bar.high - bar.low
          : Math.max(
              bar.high - bar.low,
              Math.abs(bar.high - previousClose),
              Math.abs(bar.low - previousClose),
            )
      previousClose = bar.close
      if (!Number.isFinite(range)) {
        previousClose = null
        seed = []
        atr = null
        continue
      }

      if (atr === null) {
        seed.push(range)
        if (seed.length === length) {
          atr = seed.reduce((sum, value) => sum + value, 0) / length
          seed = []
          if (Number.isFinite(atr)) output[index] = Math.max(0, atr)
          else atr = null
        }
      } else {
        const previousAtr: number = atr
        const next: number = (previousAtr * (length - 1) + range) / length
        if (Number.isFinite(next)) {
          atr = Math.max(0, next)
          output[index] = atr
        } else {
          seed = []
          atr = null
        }
      }
    }
    return points(source, { atr: output })
  },
}

export const AVERAGE_DIRECTIONAL_INDEX: IndicatorDefinition = {
  id: 'averageDirectionalIndex',
  name: 'Average Directional Index',
  shortName: 'ADX',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 14)],
  plots: [
    { id: 'adx', name: 'ADX', type: 'line', color: '#f23645' },
    { id: 'plusDI', name: '+DI', type: 'line', color: '#089981' },
    { id: 'minusDI', name: '−DI', type: 'line', color: '#f23645' },
  ],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 14)
    const adx: (number | null)[] = Array(bars.length).fill(null)
    const plusDI: (number | null)[] = Array(bars.length).fill(null)
    const minusDI: (number | null)[] = Array(bars.length).fill(null)
    let previous: Bar | null = null
    let seedCount = 0
    let trueRangeSeed = 0
    let plusDMSeed = 0
    let minusDMSeed = 0
    let smoothedTR: number | null = null
    let smoothedPlusDM: number | null = null
    let smoothedMinusDM: number | null = null
    let dxSeedSum = 0
    let dxSeedCount = 0
    let adxValue: number | null = null

    const reset = () => {
      previous = null
      seedCount = 0
      trueRangeSeed = 0
      plusDMSeed = 0
      minusDMSeed = 0
      smoothedTR = null
      smoothedPlusDM = null
      smoothedMinusDM = null
      dxSeedSum = 0
      dxSeedCount = 0
      adxValue = null
    }

    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        bar.high < bar.low ||
        bar.close < bar.low ||
        bar.close > bar.high
      ) {
        reset()
        continue
      }

      let range: number
      let plusDM: number
      let minusDM: number
      if (previous === null) {
        range = bar.high - bar.low
        plusDM = 0
        minusDM = 0
      } else {
        range = Math.max(
          bar.high - bar.low,
          Math.abs(bar.high - previous.close),
          Math.abs(bar.low - previous.close),
        )
        const upMove = bar.high - previous.high
        const downMove = previous.low - bar.low
        plusDM = upMove > downMove && upMove > 0 ? upMove : 0
        minusDM = downMove > upMove && downMove > 0 ? downMove : 0
      }
      if (
        !Number.isFinite(range) ||
        !Number.isFinite(plusDM) ||
        !Number.isFinite(minusDM)
      ) {
        reset()
        continue
      }
      previous = bar

      if (smoothedTR === null) {
        trueRangeSeed += range
        plusDMSeed += plusDM
        minusDMSeed += minusDM
        seedCount++
        if (
          !Number.isFinite(trueRangeSeed) ||
          !Number.isFinite(plusDMSeed) ||
          !Number.isFinite(minusDMSeed)
        ) {
          reset()
          continue
        }
        if (seedCount < length) continue
        smoothedTR = trueRangeSeed
        smoothedPlusDM = plusDMSeed
        smoothedMinusDM = minusDMSeed
      } else {
        smoothedTR = smoothedTR - smoothedTR / length + range
        smoothedPlusDM = smoothedPlusDM! - smoothedPlusDM! / length + plusDM
        smoothedMinusDM = smoothedMinusDM! - smoothedMinusDM! / length + minusDM
      }

      if (
        !Number.isFinite(smoothedTR) ||
        !Number.isFinite(smoothedPlusDM) ||
        !Number.isFinite(smoothedMinusDM)
      ) {
        reset()
        continue
      }
      const positive =
        smoothedTR === 0 ? 0 : (100 * smoothedPlusDM) / smoothedTR
      const negative =
        smoothedTR === 0 ? 0 : (100 * smoothedMinusDM) / smoothedTR
      if (!Number.isFinite(positive) || !Number.isFinite(negative)) {
        reset()
        continue
      }
      const positiveValue = Math.max(0, Math.min(100, positive))
      const negativeValue = Math.max(0, Math.min(100, negative))
      const diTotal = positiveValue + negativeValue
      const dx =
        diTotal === 0
          ? 0
          : (100 * Math.abs(positiveValue - negativeValue)) / diTotal
      if (!Number.isFinite(dx)) {
        reset()
        continue
      }

      plusDI[index] = positiveValue
      minusDI[index] = negativeValue
      if (adxValue === null) {
        dxSeedSum += dx
        dxSeedCount++
        if (!Number.isFinite(dxSeedSum)) {
          reset()
          continue
        }
        if (dxSeedCount === length) {
          adxValue = dxSeedSum / length
          if (Number.isFinite(adxValue)) adx[index] = adxValue
          else reset()
        }
      } else {
        const next = (adxValue * (length - 1) + dx) / length
        if (Number.isFinite(next)) {
          adxValue = Math.max(0, Math.min(100, next))
          adx[index] = adxValue
        } else {
          reset()
        }
      }
    }
    return points(bars, { adx, plusDI, minusDI })
  },
}

export const VORTEX: IndicatorDefinition = {
  id: 'vortex',
  name: 'Vortex Indicator',
  shortName: 'VI',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 14)],
  plots: [
    { id: 'plusVI', name: '+VI', type: 'line', color: '#26a69a' },
    { id: 'minusVI', name: '−VI', type: 'line', color: '#ef5350' },
  ],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 14)
    const plusMovement: (number | null)[] = Array(bars.length).fill(null)
    const minusMovement: (number | null)[] = Array(bars.length).fill(null)
    const trueRange: (number | null)[] = Array(bars.length).fill(null)
    let previousHigh: number | null = null
    let previousLow: number | null = null
    let previousClose: number | null = null
    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        bar.high < bar.low ||
        bar.close < bar.low ||
        bar.close > bar.high
      ) {
        previousHigh = null
        previousLow = null
        previousClose = null
        continue
      }

      const intrabarRange = bar.high - bar.low
      if (!Number.isFinite(intrabarRange) || intrabarRange < 0) {
        previousHigh = null
        previousLow = null
        previousClose = null
        continue
      }
      if (
        previousHigh === null ||
        previousLow === null ||
        previousClose === null
      ) {
        trueRange[index] = intrabarRange
        previousHigh = bar.high
        previousLow = bar.low
        previousClose = bar.close
        continue
      }

      const plus = Math.abs(bar.high - previousLow)
      const minus = Math.abs(bar.low - previousHigh)
      const range = Math.max(
        intrabarRange,
        Math.abs(bar.high - previousClose),
        Math.abs(bar.low - previousClose),
      )
      if (
        !Number.isFinite(plus) ||
        !Number.isFinite(minus) ||
        !Number.isFinite(range)
      ) {
        previousHigh = null
        previousLow = null
        previousClose = null
        continue
      }
      plusMovement[index] = plus
      minusMovement[index] = minus
      trueRange[index] = range
      previousHigh = bar.high
      previousLow = bar.low
      previousClose = bar.close
    }

    const plusVI: (number | null)[] = Array(bars.length).fill(null)
    const minusVI: (number | null)[] = Array(bars.length).fill(null)
    for (let index = length; index < bars.length; index++) {
      let plusSum = 0
      let minusSum = 0
      let rangeSum = 0
      let valid = true
      for (let offset = index - length + 1; offset <= index; offset++) {
        const plus = plusMovement[offset]
        const minus = minusMovement[offset]
        const range = trueRange[offset]
        if (plus === null || minus === null || range === null) {
          valid = false
          break
        }
        plusSum += plus
        minusSum += minus
        rangeSum += range
        if (
          !Number.isFinite(plusSum) ||
          !Number.isFinite(minusSum) ||
          !Number.isFinite(rangeSum)
        ) {
          valid = false
          break
        }
      }
      if (!valid || rangeSum <= 0) continue
      const plusRatio = plusSum / rangeSum
      const minusRatio = minusSum / rangeSum
      if (Number.isFinite(plusRatio) && Number.isFinite(minusRatio)) {
        plusVI[index] = plusRatio
        minusVI[index] = minusRatio
      }
    }
    return points(bars, { plusVI, minusVI })
  },
}

export const SUPERTREND: IndicatorDefinition = {
  id: 'supertrend',
  name: 'Supertrend',
  shortName: 'Supertrend',
  pane: 'overlay',
  inputs: [
    integerInput('period', 'ATR length', 10),
    {
      id: 'multiplier',
      name: 'Multiplier',
      default: 3,
      min: 0.1,
      max: 10,
      step: 0.1,
    },
  ],
  plots: [
    { id: 'supertrend', name: 'Supertrend', type: 'line', color: '#089981' },
  ],
  calculate(bars, inputs) {
    const atrLength = period(inputs, 'period', 10)
    const rawMultiplier = inputs.multiplier ?? 3
    const multiplier = Number.isFinite(rawMultiplier)
      ? Math.max(0.1, Math.min(10, rawMultiplier))
      : 3
    const atr = AVERAGE_TRUE_RANGE.calculate(bars, { period: atrLength }).map(
      (point) => point.values.atr ?? null,
    )
    const output: (number | null)[] = Array(bars.length).fill(null)
    let previousUpper: number | null = null
    let previousLower: number | null = null
    let previousClose: number | null = null
    let trend: 'up' | 'down' | null = null

    const reset = () => {
      previousUpper = null
      previousLower = null
      previousClose = null
      trend = null
    }

    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      const range = atr[index]
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        bar.high < bar.low ||
        bar.close < bar.low ||
        bar.close > bar.high ||
        range === null ||
        !Number.isFinite(range)
      ) {
        reset()
        continue
      }

      const midpoint = bar.low + (bar.high - bar.low) / 2
      const basicUpper = midpoint + multiplier * range
      const basicLower = midpoint - multiplier * range
      if (
        !Number.isFinite(midpoint) ||
        !Number.isFinite(basicUpper) ||
        !Number.isFinite(basicLower)
      ) {
        reset()
        continue
      }

      if (
        previousUpper === null ||
        previousLower === null ||
        previousClose === null ||
        trend === null
      ) {
        trend = bar.close >= midpoint ? 'up' : 'down'
        previousUpper = basicUpper
        previousLower = basicLower
        previousClose = bar.close
        output[index] = trend === 'up' ? basicLower : basicUpper
        continue
      }

      const upper: number =
        basicUpper < previousUpper || previousClose > previousUpper
          ? basicUpper
          : previousUpper
      const lower: number =
        basicLower > previousLower || previousClose < previousLower
          ? basicLower
          : previousLower
      if (!Number.isFinite(upper) || !Number.isFinite(lower)) {
        reset()
        continue
      }

      if (trend === 'up') {
        if (bar.close < previousLower) trend = 'down'
      } else if (bar.close > previousUpper) {
        trend = 'up'
      }
      const active = trend === 'up' ? lower : upper
      if (!Number.isFinite(active)) {
        reset()
        continue
      }
      output[index] = active
      previousUpper = upper
      previousLower = lower
      previousClose = bar.close
    }
    return points(bars, { supertrend: output })
  },
}

export const KELTNER_CHANNELS: IndicatorDefinition = {
  id: 'keltnerChannels',
  name: 'Keltner Channels',
  shortName: 'KC',
  pane: 'overlay',
  inputs: [
    integerInput('period', 'Length', 20),
    integerInput('atrPeriod', 'ATR length', 10),
    {
      id: 'multiplier',
      name: 'ATR multiplier',
      default: 2,
      min: 0.1,
      max: 10,
      step: 0.1,
    },
  ],
  plots: [
    { id: 'upper', name: 'Upper', type: 'line', color: '#ff6d00' },
    { id: 'middle', name: 'EMA', type: 'line', color: '#2962ff' },
    { id: 'lower', name: 'Lower', type: 'line', color: '#ab47bc' },
  ],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 20)
    const atrPeriod = period(inputs, 'atrPeriod', 10)
    const rawMultiplier = inputs.multiplier ?? 2
    const multiplier = Number.isFinite(rawMultiplier)
      ? Math.max(0.1, Math.min(10, rawMultiplier))
      : 2
    const middle = ema(closes(bars), length)
    const atr = AVERAGE_TRUE_RANGE.calculate(bars, { period: atrPeriod }).map(
      (point) => point.values.atr ?? null,
    )
    const upper: (number | null)[] = Array(bars.length).fill(null)
    const lower: (number | null)[] = Array(bars.length).fill(null)
    for (let index = 0; index < bars.length; index++) {
      const center = middle[index]
      const range = atr[index]
      if (
        center === null ||
        range === null ||
        !Number.isFinite(center) ||
        !Number.isFinite(range)
      )
        continue
      const upperValue = center + multiplier * range
      const lowerValue = center - multiplier * range
      if (!Number.isFinite(upperValue) || !Number.isFinite(lowerValue)) continue
      upper[index] = upperValue
      lower[index] = lowerValue
    }
    return points(bars, { upper, middle, lower })
  },
}

export const COMMODITY_CHANNEL_INDEX: IndicatorDefinition = {
  id: 'cci',
  name: 'Commodity Channel Index',
  shortName: 'CCI',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 20)],
  plots: [{ id: 'cci', name: 'CCI', type: 'line', color: '#ab47bc' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 20)
    const typicalPrices = bars.map((bar) => {
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        bar.high < bar.low
      )
        return Number.NaN
      return bar.high / 3 + bar.low / 3 + bar.close / 3
    })
    const averages = sma(typicalPrices, length)
    const output: (number | null)[] = Array(bars.length).fill(null)
    for (let index = length - 1; index < bars.length; index++) {
      const average = averages[index]
      if (average === null || average === undefined) continue
      const window = typicalPrices.slice(index - length + 1, index + 1)
      if (!window.every(Number.isFinite)) continue
      const meanDeviation =
        window.reduce((sum, value) => sum + Math.abs(value - average), 0) /
        length
      if (!Number.isFinite(meanDeviation)) continue
      if (meanDeviation === 0) {
        output[index] = 0
        continue
      }
      const value = (typicalPrices[index]! - average) / (0.015 * meanDeviation)
      if (Number.isFinite(value)) output[index] = value
    }
    return points(bars, { cci: output })
  },
}

export const RATE_OF_CHANGE: IndicatorDefinition = {
  id: 'roc',
  name: 'Rate of Change',
  shortName: 'ROC',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 12)],
  plots: [{ id: 'roc', name: 'ROC', type: 'line', color: '#26a69a' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 12)
    const output: (number | null)[] = Array(bars.length).fill(null)
    for (let index = length; index < bars.length; index++) {
      const current = bars[index]!.close
      const previous = bars[index - length]!.close
      if (
        !Number.isFinite(current) ||
        !Number.isFinite(previous) ||
        previous === 0
      )
        continue
      const value = 100 * (current / previous - 1)
      if (Number.isFinite(value)) output[index] = value
    }
    return points(bars, { roc: output })
  },
}

export const ELDER_FORCE_INDEX: IndicatorDefinition = {
  id: 'elderForceIndex',
  name: "Elder's Force Index",
  shortName: 'EFI',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 13)],
  plots: [
    { id: 'forceIndex', name: 'Force Index', type: 'line', color: '#26a69a' },
  ],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 13)
    const raw: (number | null)[] = Array(bars.length).fill(null)
    const output: (number | null)[] = Array(bars.length).fill(null)
    let previousClose: number | null = null

    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.close) ||
        !Number.isFinite(bar.volume) ||
        bar.volume < 0
      ) {
        previousClose = null
        continue
      }
      if (previousClose === null) {
        previousClose = bar.close
        continue
      }
      const force = (bar.close - previousClose) * bar.volume
      if (!Number.isFinite(force)) {
        previousClose = null
        continue
      }
      raw[index] = force
      previousClose = bar.close
    }

    const smoothed = ema(raw, length)
    for (let index = 0; index < smoothed.length; index++) {
      const value = smoothed[index]
      if (typeof value === 'number' && Number.isFinite(value))
        output[index] = value
    }
    return points(bars, { forceIndex: output })
  },
}

export const MONEY_FLOW_INDEX: IndicatorDefinition = {
  id: 'mfi',
  name: 'Money Flow Index',
  shortName: 'MFI',
  pane: 'separate',
  inputs: [integerInput('period', 'Length', 14)],
  plots: [{ id: 'mfi', name: 'MFI', type: 'line', color: '#26a69a' }],
  calculate(bars, inputs) {
    const length = period(inputs, 'period', 14)
    const output: (number | null)[] = Array(bars.length).fill(null)
    const positiveFlows: (number | null)[] = Array(bars.length).fill(null)
    const negativeFlows: (number | null)[] = Array(bars.length).fill(null)
    let previousTypicalPrice: number | null = null

    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        !Number.isFinite(bar.volume) ||
        bar.high < bar.low ||
        bar.volume < 0
      ) {
        previousTypicalPrice = null
        continue
      }
      const typicalPrice = bar.high / 3 + bar.low / 3 + bar.close / 3
      const moneyFlow = Math.abs(typicalPrice * bar.volume)
      if (!Number.isFinite(typicalPrice) || !Number.isFinite(moneyFlow)) {
        previousTypicalPrice = null
        continue
      }
      if (previousTypicalPrice !== null) {
        if (typicalPrice > previousTypicalPrice) {
          positiveFlows[index] = moneyFlow
          negativeFlows[index] = 0
        } else if (typicalPrice < previousTypicalPrice) {
          positiveFlows[index] = 0
          negativeFlows[index] = moneyFlow
        } else {
          positiveFlows[index] = 0
          negativeFlows[index] = 0
        }
      }
      previousTypicalPrice = typicalPrice
    }

    for (let index = length; index < bars.length; index++) {
      const start = index - length + 1
      const positiveWindow = positiveFlows.slice(start, index + 1)
      const negativeWindow = negativeFlows.slice(start, index + 1)
      if (
        positiveWindow.length !== length ||
        negativeWindow.length !== length ||
        !positiveWindow.every((flow) => flow !== null) ||
        !negativeWindow.every((flow) => flow !== null)
      )
        continue
      const positive = positiveWindow.reduce((sum, flow) => sum + flow!, 0)
      const negative = negativeWindow.reduce((sum, flow) => sum + flow!, 0)
      const total = positive + negative
      const value = total === 0 ? 50 : (100 * positive) / total
      if (Number.isFinite(value))
        output[index] = Math.max(0, Math.min(100, value))
    }
    return points(bars, { mfi: output })
  },
}

export const ON_BALANCE_VOLUME: IndicatorDefinition = {
  id: 'obv',
  name: 'On-Balance Volume',
  shortName: 'OBV',
  pane: 'separate',
  inputs: [],
  plots: [{ id: 'obv', name: 'OBV', type: 'line', color: '#2962ff' }],
  calculate(bars) {
    const output: (number | null)[] = Array(bars.length).fill(null)
    let cumulative = 0
    let previousClose: number | null = null
    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.close) ||
        !Number.isFinite(bar.volume) ||
        bar.volume < 0
      ) {
        previousClose = null
        continue
      }
      if (previousClose === null) {
        output[index] = cumulative
        previousClose = bar.close
        continue
      }
      const next =
        bar.close > previousClose
          ? cumulative + bar.volume
          : bar.close < previousClose
            ? cumulative - bar.volume
            : cumulative
      if (!Number.isFinite(next)) {
        cumulative = 0
        previousClose = null
        continue
      }
      cumulative = next
      previousClose = bar.close
      output[index] = cumulative
    }
    return points(bars, { obv: output })
  },
}

export const PRICE_VOLUME_TREND: IndicatorDefinition = {
  id: 'priceVolumeTrend',
  name: 'Price Volume Trend',
  shortName: 'PVT',
  pane: 'separate',
  inputs: [],
  plots: [{ id: 'pvt', name: 'PVT', type: 'line', color: '#2962ff' }],
  calculate(bars) {
    const output: (number | null)[] = Array(bars.length).fill(null)
    let cumulative = 0
    let previousClose: number | null = null
    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.close) ||
        !Number.isFinite(bar.volume) ||
        bar.volume < 0
      ) {
        previousClose = null
        continue
      }
      if (previousClose === null) {
        output[index] = cumulative
        previousClose = bar.close
        continue
      }
      if (previousClose === 0) {
        previousClose = bar.close
        continue
      }
      const percentChange = (bar.close - previousClose) / previousClose
      const contribution = bar.volume * percentChange
      const next = cumulative + contribution
      if (
        !Number.isFinite(percentChange) ||
        !Number.isFinite(contribution) ||
        !Number.isFinite(next)
      ) {
        cumulative = 0
        previousClose = null
        continue
      }
      cumulative = next
      previousClose = bar.close
      output[index] = cumulative
    }
    return points(bars, { pvt: output })
  },
}

export const ACCUMULATION_DISTRIBUTION: IndicatorDefinition = {
  id: 'accumulationDistribution',
  name: 'Accumulation/Distribution Line',
  shortName: 'A/D',
  pane: 'separate',
  inputs: [],
  plots: [{ id: 'adl', name: 'A/D', type: 'line', color: '#26a69a' }],
  calculate(bars) {
    const output: (number | null)[] = Array(bars.length).fill(null)
    let cumulative = 0
    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.open) ||
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        !Number.isFinite(bar.volume) ||
        bar.volume < 0 ||
        bar.high < bar.low ||
        bar.close < bar.low ||
        bar.close > bar.high
      )
        continue

      const range = bar.high - bar.low
      const multiplier =
        range === 0 ? 0 : (bar.close - bar.low - (bar.high - bar.close)) / range
      const moneyFlowVolume = multiplier * bar.volume
      if (!Number.isFinite(range) || !Number.isFinite(moneyFlowVolume)) {
        cumulative = 0
        continue
      }
      const next = cumulative + moneyFlowVolume
      if (!Number.isFinite(next)) {
        cumulative = 0
        continue
      }
      cumulative = next
      output[index] = cumulative
    }
    return points(bars, { adl: output })
  },
}

export const PARABOLIC_SAR: IndicatorDefinition = {
  id: 'parabolicSar',
  name: 'Parabolic SAR',
  shortName: 'SAR',
  pane: 'overlay',
  inputs: [
    {
      id: 'step',
      name: 'Acceleration step',
      default: 0.02,
      min: 0.01,
      max: 0.2,
      step: 0.01,
    },
    {
      id: 'maximum',
      name: 'Maximum acceleration',
      default: 0.2,
      min: 0.02,
      max: 1,
      step: 0.01,
    },
  ],
  plots: [{ id: 'sar', name: 'SAR', type: 'line', color: '#ab47bc' }],
  calculate(bars, inputs) {
    const rawStep = inputs.step ?? 0.02
    const step = Number.isFinite(rawStep)
      ? Math.max(0.01, Math.min(0.2, rawStep))
      : 0.02
    const rawMaximum = inputs.maximum ?? 0.2
    const maximum = Number.isFinite(rawMaximum)
      ? Math.max(step, Math.max(0.02, Math.min(1, rawMaximum)))
      : 0.2
    const output: (number | null)[] = Array(bars.length).fill(null)
    let trend: 'up' | 'down' | null = null
    let sar = 0
    let extreme = 0
    let acceleration = step
    const recent: Bar[] = []

    const reset = () => {
      trend = null
      sar = 0
      extreme = 0
      acceleration = step
      recent.length = 0
    }

    for (let index = 0; index < bars.length; index++) {
      const bar = bars[index]!
      if (
        !Number.isFinite(bar.high) ||
        !Number.isFinite(bar.low) ||
        !Number.isFinite(bar.close) ||
        bar.high < bar.low
      ) {
        reset()
        continue
      }

      if (trend === null) {
        recent.push(bar)
        if (recent.length < 2) continue
        const first = recent[0]!
        trend = bar.close >= first.close ? 'up' : 'down'
        sar = trend === 'up' ? first.low : first.high
        extreme =
          trend === 'up'
            ? Math.max(first.high, bar.high)
            : Math.min(first.low, bar.low)
        acceleration = step
        output[index] = sar
        continue
      }

      const previous = recent[recent.length - 1]!
      const beforePrevious = recent[recent.length - 2]!
      let next = sar + acceleration * (extreme - sar)
      if (trend === 'up') {
        next = Math.min(next, previous.low, beforePrevious.low)
        if (bar.low < next) {
          trend = 'down'
          next = extreme
          extreme = bar.low
          acceleration = step
        } else if (bar.high > extreme) {
          extreme = bar.high
          acceleration = Math.min(maximum, acceleration + step)
        }
      } else {
        next = Math.max(next, previous.high, beforePrevious.high)
        if (bar.high > next) {
          trend = 'up'
          next = extreme
          extreme = bar.high
          acceleration = step
        } else if (bar.low < extreme) {
          extreme = bar.low
          acceleration = Math.min(maximum, acceleration + step)
        }
      }

      if (
        !Number.isFinite(next) ||
        !Number.isFinite(extreme) ||
        !Number.isFinite(acceleration)
      ) {
        reset()
        continue
      }
      sar = next
      output[index] = sar
      recent.push(bar)
      if (recent.length > 2) recent.shift()
    }
    return points(bars, { sar: output })
  },
}

export const BUILTIN_INDICATORS = [
  SMA,
  EMA,
  HULL_MOVING_AVERAGE,
  KAUFMAN_ADAPTIVE_MOVING_AVERAGE,
  VOLUME_WEIGHTED_MOVING_AVERAGE,
  VWAP,
  PIVOT_POINTS_STANDARD,
  RSI,
  TRUE_STRENGTH_INDEX,
  CHANDE_MOMENTUM_OSCILLATOR,
  CHOPPINESS_INDEX,
  ULTIMATE_OSCILLATOR,
  MACD,
  PERCENTAGE_PRICE_OSCILLATOR,
  TRIX,
  AWESOME_OSCILLATOR,
  CHAIKIN_OSCILLATOR,
  CHAIKIN_VOLATILITY,
  CHAIKIN_MONEY_FLOW,
  BOLLINGER_BANDS,
  BOLLINGER_PERCENT_B,
  BOLLINGER_BANDWIDTH,
  DONCHIAN_CHANNELS,
  ICHIMOKU_CLOUD,
  VOLUME_PROFILE_VISIBLE_RANGE,
  VOLUME,
  STOCHASTIC,
  STOCHASTIC_RSI,
  WILLIAMS_R,
  AROON,
  AVERAGE_TRUE_RANGE,
  AVERAGE_DIRECTIONAL_INDEX,
  VORTEX,
  SUPERTREND,
  KELTNER_CHANNELS,
  COMMODITY_CHANNEL_INDEX,
  RATE_OF_CHANGE,
  ELDER_FORCE_INDEX,
  MONEY_FLOW_INDEX,
  ON_BALANCE_VOLUME,
  PRICE_VOLUME_TREND,
  ACCUMULATION_DISTRIBUTION,
  PARABOLIC_SAR,
] as const
