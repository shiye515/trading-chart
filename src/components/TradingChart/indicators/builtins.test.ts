import { describe, expect, it } from 'vitest'
import {
  AROON,
  ACCUMULATION_DISTRIBUTION,
  CHANDE_MOMENTUM_OSCILLATOR,
  CHOPPINESS_INDEX,
  CHAIKIN_MONEY_FLOW,
  CHAIKIN_OSCILLATOR,
  CHAIKIN_VOLATILITY,
  DONCHIAN_CHANNELS,
  ELDER_FORCE_INDEX,
  ICHIMOKU_CLOUD,
  AVERAGE_DIRECTIONAL_INDEX,
  AVERAGE_TRUE_RANGE,
  AWESOME_OSCILLATOR,
  BOLLINGER_BANDS,
  BOLLINGER_BANDWIDTH,
  BOLLINGER_PERCENT_B,
  BUILTIN_INDICATORS,
  COMMODITY_CHANNEL_INDEX,
  HULL_MOVING_AVERAGE,
  KAUFMAN_ADAPTIVE_MOVING_AVERAGE,
  KELTNER_CHANNELS,
  EMA,
  MACD,
  MONEY_FLOW_INDEX,
  ON_BALANCE_VOLUME,
  PRICE_VOLUME_TREND,
  PARABOLIC_SAR,
  PIVOT_POINTS_STANDARD,
  PERCENTAGE_PRICE_OSCILLATOR,
  RATE_OF_CHANGE,
  RSI,
  SMA,
  SUPERTREND,
  VORTEX,
  TRUE_STRENGTH_INDEX,
  TRIX,
  ULTIMATE_OSCILLATOR,
  STOCHASTIC,
  STOCHASTIC_RSI,
  VOLUME,
  VOLUME_PROFILE_VISIBLE_RANGE,
  VOLUME_WEIGHTED_MOVING_AVERAGE,
  VWAP,
  WILLIAMS_R,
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
  it('registers the forty-three built-ins with the documented default parameters', () => {
    expect(BUILTIN_INDICATORS.map((item) => item.id)).toEqual([
      'sma',
      'ema',
      'hullMovingAverage',
      'kaufmanAdaptiveMovingAverage',
      'vwma',
      'vwap',
      'pivotPointsStandard',
      'rsi',
      'trueStrengthIndex',
      'chandeMomentumOscillator',
      'choppinessIndex',
      'ultimateOscillator',
      'macd',
      'ppo',
      'trix',
      'awesomeOscillator',
      'chaikinOscillator',
      'chaikinVolatility',
      'chaikinMoneyFlow',
      'bollingerBands',
      'bollingerPercentB',
      'bollingerBandwidth',
      'donchianChannels',
      'ichimokuCloud',
      'volumeProfileVisibleRange',
      'volume',
      'stochastic',
      'stochasticRsi',
      'williamsR',
      'aroon',
      'atr',
      'averageDirectionalIndex',
      'vortex',
      'supertrend',
      'keltnerChannels',
      'cci',
      'roc',
      'elderForceIndex',
      'mfi',
      'obv',
      'priceVolumeTrend',
      'accumulationDistribution',
      'parabolicSar',
    ])
    expect(SMA.inputs[0]?.default).toBe(9)
    expect(EMA.inputs[0]?.default).toBe(9)
    expect(HULL_MOVING_AVERAGE.inputs[0]?.default).toBe(9)
    expect(HULL_MOVING_AVERAGE.pane).toBe('overlay')
    expect(ICHIMOKU_CLOUD.inputs.map((input) => input.default)).toEqual([
      9, 26, 52, 26,
    ])
    expect(ICHIMOKU_CLOUD.pane).toBe('overlay')
    expect(
      VOLUME_PROFILE_VISIBLE_RANGE.inputs.map((input) => input.default),
    ).toEqual([24, 70])
    expect(VOLUME_PROFILE_VISIBLE_RANGE.pane).toBe('overlay')
    expect(
      KAUFMAN_ADAPTIVE_MOVING_AVERAGE.inputs.map((input) => input.default),
    ).toEqual([10, 2, 30])
    expect(KAUFMAN_ADAPTIVE_MOVING_AVERAGE.pane).toBe('overlay')
    expect(VOLUME_WEIGHTED_MOVING_AVERAGE.inputs[0]?.default).toBe(20)
    expect(VOLUME_WEIGHTED_MOVING_AVERAGE.pane).toBe('overlay')
    expect(PIVOT_POINTS_STANDARD.inputs).toEqual([])
    expect(PIVOT_POINTS_STANDARD.pane).toBe('overlay')
    expect(PIVOT_POINTS_STANDARD.plots.map((plot) => plot.id)).toEqual([
      'pivot',
      'r1',
      's1',
      'r2',
      's2',
      'r3',
      's3',
    ])
    expect(CHAIKIN_VOLATILITY.inputs.map((input) => input.default)).toEqual([
      10, 10,
    ])
    expect(CHAIKIN_VOLATILITY.pane).toBe('separate')
    expect(
      CHAIKIN_VOLATILITY.plots.map((plot) => [plot.id, plot.type]),
    ).toEqual([['chaikinVolatility', 'line']])
    expect(RSI.inputs[0]?.default).toBe(14)
    expect(TRUE_STRENGTH_INDEX.inputs.map((input) => input.default)).toEqual([
      25, 13, 7,
    ])
    expect(TRUE_STRENGTH_INDEX.pane).toBe('separate')
    expect(CHANDE_MOMENTUM_OSCILLATOR.inputs[0]?.default).toBe(14)
    expect(CHANDE_MOMENTUM_OSCILLATOR.pane).toBe('separate')
    expect(CHOPPINESS_INDEX.inputs[0]?.default).toBe(14)
    expect(CHOPPINESS_INDEX.inputs[0]?.min).toBe(2)
    expect(CHOPPINESS_INDEX.pane).toBe('separate')
    expect(BOLLINGER_PERCENT_B.inputs.map((input) => input.default)).toEqual([
      20, 2,
    ])
    expect(BOLLINGER_PERCENT_B.pane).toBe('separate')
    expect(BOLLINGER_BANDWIDTH.inputs.map((input) => input.default)).toEqual([
      20, 2,
    ])
    expect(BOLLINGER_BANDWIDTH.pane).toBe('separate')
    expect(ULTIMATE_OSCILLATOR.inputs.map((input) => input.default)).toEqual([
      7, 14, 28,
    ])
    expect(ULTIMATE_OSCILLATOR.pane).toBe('separate')
    expect(TRUE_STRENGTH_INDEX.inputs.map((input) => input.default)).toEqual([
      25, 13, 7,
    ])
    expect(TRUE_STRENGTH_INDEX.pane).toBe('separate')
    expect(MACD.inputs.map((input) => input.default)).toEqual([12, 26, 9])
    expect(
      PERCENTAGE_PRICE_OSCILLATOR.inputs.map((input) => input.default),
    ).toEqual([12, 26, 9])
    expect(PERCENTAGE_PRICE_OSCILLATOR.pane).toBe('separate')
    expect(TRIX.inputs.map((input) => input.default)).toEqual([18, 9])
    expect(TRIX.pane).toBe('separate')
    expect(PERCENTAGE_PRICE_OSCILLATOR.plots.map((plot) => plot.type)).toEqual([
      'line',
      'line',
      'histogram',
    ])
    expect(CHAIKIN_OSCILLATOR.inputs.map((input) => input.default)).toEqual([
      3, 10,
    ])
    expect(CHAIKIN_OSCILLATOR.pane).toBe('separate')
    expect(CHAIKIN_MONEY_FLOW.inputs[0]?.default).toBe(20)
    expect(CHAIKIN_MONEY_FLOW.pane).toBe('separate')
    expect(ELDER_FORCE_INDEX.inputs[0]?.default).toBe(13)
    expect(ELDER_FORCE_INDEX.pane).toBe('separate')
    expect(DONCHIAN_CHANNELS.inputs[0]?.default).toBe(20)
    expect(DONCHIAN_CHANNELS.pane).toBe('overlay')
    expect(SUPERTREND.inputs.map((input) => input.default)).toEqual([10, 3])
    expect(SUPERTREND.pane).toBe('overlay')
    expect(BOLLINGER_BANDS.inputs.map((input) => input.default)).toEqual([
      20, 2,
    ])
    expect(KELTNER_CHANNELS.inputs.map((input) => input.default)).toEqual([
      20, 10, 2,
    ])
    expect(KELTNER_CHANNELS.pane).toBe('overlay')
    expect(VOLUME.inputs).toEqual([])
    expect(STOCHASTIC.inputs.map((input) => input.default)).toEqual([14, 3, 3])
    expect(STOCHASTIC.plots.map((plot) => [plot.id, plot.type])).toEqual([
      ['k', 'line'],
      ['d', 'line'],
    ])
    expect(STOCHASTIC_RSI.inputs.map((input) => input.default)).toEqual([
      14, 14, 3, 3,
    ])
    expect(STOCHASTIC_RSI.pane).toBe('separate')
    expect(STOCHASTIC_RSI.plots.map((plot) => [plot.id, plot.type])).toEqual([
      ['k', 'line'],
      ['d', 'line'],
    ])
    expect(WILLIAMS_R.inputs[0]?.default).toBe(14)
    expect(WILLIAMS_R.pane).toBe('separate')
    expect(AROON.inputs[0]?.default).toBe(25)
    expect(AROON.pane).toBe('separate')
    expect(AVERAGE_TRUE_RANGE.inputs[0]?.default).toBe(14)
    expect(AVERAGE_TRUE_RANGE.pane).toBe('separate')
    expect(AVERAGE_DIRECTIONAL_INDEX.inputs[0]?.default).toBe(14)
    expect(VORTEX.inputs[0]?.default).toBe(14)
    expect(VORTEX.pane).toBe('separate')
    expect(VORTEX.plots.map((plot) => plot.id)).toEqual(['plusVI', 'minusVI'])
    expect(AWESOME_OSCILLATOR.inputs.map((input) => input.default)).toEqual([
      5, 34,
    ])
    expect(AWESOME_OSCILLATOR.pane).toBe('separate')
    expect(AWESOME_OSCILLATOR.plots[0]?.type).toBe('histogram')
    expect(AVERAGE_DIRECTIONAL_INDEX.pane).toBe('separate')
    expect(AVERAGE_DIRECTIONAL_INDEX.plots.map((plot) => plot.id)).toEqual([
      'adx',
      'plusDI',
      'minusDI',
    ])
    expect(COMMODITY_CHANNEL_INDEX.inputs[0]?.default).toBe(20)
    expect(COMMODITY_CHANNEL_INDEX.pane).toBe('separate')
    expect(RATE_OF_CHANGE.inputs[0]?.default).toBe(12)
    expect(RATE_OF_CHANGE.pane).toBe('separate')
    expect(MONEY_FLOW_INDEX.inputs[0]?.default).toBe(14)
    expect(MONEY_FLOW_INDEX.pane).toBe('separate')
    expect(ON_BALANCE_VOLUME.inputs).toEqual([])
    expect(ON_BALANCE_VOLUME.pane).toBe('separate')
    expect(PRICE_VOLUME_TREND.inputs).toEqual([])
    expect(PRICE_VOLUME_TREND.pane).toBe('separate')
    expect(ACCUMULATION_DISTRIBUTION.inputs).toEqual([])
    expect(ACCUMULATION_DISTRIBUTION.pane).toBe('separate')
    expect(PARABOLIC_SAR.inputs.map((input) => input.default)).toEqual([
      0.02, 0.2,
    ])
    expect(PARABOLIC_SAR.pane).toBe('overlay')
  })

  it('outputs raw volume in the up or down column by source candle direction', () => {
    const source = [
      { ...bars([12])[0]!, open: 10, high: 14, low: 9, volume: 5 },
      { ...bars([10])[0]!, open: 12, high: 13, low: 8, volume: 7 },
      { ...bars([10])[0]!, open: 10, high: 12, low: 9, volume: 3 },
      { ...bars([10])[0]!, open: 10, high: 12, low: 9, volume: 0 },
      { ...bars([10])[0]!, open: 10, high: 12, low: 9, volume: -1 },
      { ...bars([10])[0]!, open: Number.NaN, high: 12, low: 9, volume: 4 },
      { ...bars([10])[0]!, open: 10, high: 12, low: 9, volume: Number.NaN },
    ]
    source.forEach((item, index) => (item.time = index * 60_000))
    const result = VOLUME.calculate(source, {})
    expect(result.map((point) => point.time)).toEqual(
      source.map((item) => item.time),
    )
    expect(value(result, 'upVolume')).toEqual([5, null, 3, 0, null, null, null])
    expect(value(result, 'downVolume')).toEqual([
      null,
      7,
      null,
      null,
      null,
      null,
      null,
    ])
  })

  it('calculates raw %K, smoothed %K and %D with configurable periods', () => {
    const source = [
      { ...bars([5])[0]!, high: 10, low: 0 },
      { ...bars([10])[0]!, high: 12, low: 2 },
      { ...bars([8])[0]!, high: 14, low: 4 },
      { ...bars([14])[0]!, high: 16, low: 2 },
    ]
    source.forEach((item, index) => (item.time = index * 60_000))
    const result = STOCHASTIC.calculate(source, {
      lookback: 3,
      kSmoothing: 1,
      dSmoothing: 2,
    })
    expect(value(result, 'k').slice(0, 2)).toEqual([null, null])
    expect(value(result, 'k')[2]).toBeCloseTo(400 / 7)
    expect(value(result, 'k')[3]).toBeCloseTo(600 / 7)
    expect(value(result, 'd').slice(0, 3)).toEqual([null, null, null])
    expect(value(result, 'd')[3]).toBeCloseTo(500 / 7)
  })

  it('uses 50 for a flat high-low range and recovers after invalid OHLC windows', () => {
    const source = [
      { ...bars([7])[0]!, high: 7, low: 7 },
      { ...bars([7])[0]!, high: 7, low: 7 },
      { ...bars([7])[0]!, high: 7, low: 7 },
      { ...bars([Number.NaN])[0]!, high: 8, low: 6 },
      { ...bars([9])[0]!, high: 10, low: 8 },
      { ...bars([9])[0]!, high: 10, low: 8 },
      { ...bars([9])[0]!, high: 10, low: 8 },
    ]
    source.forEach((item, index) => (item.time = index * 60_000))
    const result = STOCHASTIC.calculate(source, {
      lookback: 3,
      kSmoothing: 1,
      dSmoothing: 1,
    })
    expect(value(result, 'k')).toEqual([null, null, 50, null, null, null, 50])
    expect(value(result, 'd')).toEqual(value(result, 'k'))
  })

  it('keeps stochastic values bounded and skips non-finite input windows', () => {
    const source = bars([1, 4, 2, Number.NaN, 6, 3, 7])
    source.forEach((item, index) => {
      item.high = [2, 5, 3, 9, 7, 4, 8][index]!
      item.low = [0, 3, 1, 7, 5, 2, 6][index]!
    })
    const result = STOCHASTIC.calculate(source, {
      lookback: 2,
      kSmoothing: 2,
      dSmoothing: 2,
    })
    expect(result).toHaveLength(source.length)
    for (const line of ['k', 'd']) {
      for (const item of value(result, line)) {
        expect(item === null || (item >= 0 && item <= 100)).toBe(true)
      }
    }
    expect(value(result, 'k')[4]).toBeNull()
  })

  it('calculates Stochastic RSI from Wilder RSI and smooths K then D', () => {
    const result = STOCHASTIC_RSI.calculate(bars([10, 11, 10, 12, 9, 14]), {
      rsiLength: 2,
      stochLength: 2,
      kSmoothing: 1,
      dSmoothing: 1,
    })
    expect(value(result, 'k').slice(0, 3)).toEqual([null, null, null])
    expect(value(result, 'k')[3]).toBeCloseTo(100)
    expect(value(result, 'k')[4]).toBeCloseTo(0)
    expect(value(result, 'k')[5]).toBeCloseTo(100)
    expect(value(result, 'd')).toEqual(value(result, 'k'))
  })

  it('uses a neutral value for flat RSI ranges and recovers after invalid closes', () => {
    const flat = STOCHASTIC_RSI.calculate(bars([10, 10, 10, 10, 10]), {
      rsiLength: 2,
      stochLength: 2,
      kSmoothing: 1,
      dSmoothing: 1,
    })
    expect(value(flat, 'k')).toEqual([null, null, null, 50, 50])
    expect(value(flat, 'd')).toEqual([null, null, null, 50, 50])

    const recovery = STOCHASTIC_RSI.calculate(
      bars([1, 2, 3, 4, Number.NaN, 6, 7, 8, 9, 10, 11, 12]),
      { rsiLength: 2, stochLength: 2, kSmoothing: 2, dSmoothing: 2 },
    )
    expect(value(recovery, 'k').slice(4, 9)).toEqual(Array(5).fill(null))
    expect(value(recovery, 'k')[9]).toBe(50)
    expect(value(recovery, 'd').slice(4, 10)).toEqual(Array(6).fill(null))
    expect(value(recovery, 'd')[10]).toBe(50)
  })

  it('calculates True Range and Wilder ATR with a full-period seed', () => {
    const source = [
      { ...bars([10])[0]!, high: 12, low: 8 },
      { ...bars([13])[0]!, high: 14, low: 9 },
      { ...bars([12])[0]!, high: 15, low: 11 },
      { ...bars([17])[0]!, high: 18, low: 12 },
    ]
    source.forEach((item, index) => (item.time = index * 60_000))
    const result = AVERAGE_TRUE_RANGE.calculate(source, { period: 3 })
    expect(value(result, 'atr').slice(0, 2)).toEqual([null, null])
    expect(value(result, 'atr')[2]).toBeCloseTo(13 / 3)
    expect(value(result, 'atr')[3]).toBeCloseTo(44 / 9)
  })

  it('starts the first TR with high-low, resets on invalid OHLC and warms again', () => {
    const source = [
      { ...bars([10])[0]!, high: 12, low: 8 },
      { ...bars([12])[0]!, high: 14, low: 10 },
      { ...bars([Number.NaN])[0]!, high: 16, low: 12 },
      { ...bars([20])[0]!, high: 23, low: 19 },
      { ...bars([22])[0]!, high: 25, low: 20 },
      { ...bars([21])[0]!, high: 24, low: 18 },
    ]
    source.forEach((item, index) => (item.time = index * 60_000))
    const result = AVERAGE_TRUE_RANGE.calculate(source, { period: 2 })
    expect(value(result, 'atr')).toEqual([null, 4, null, null, 4.5, 5.25])
  })

  it('uses a custom length and skips non-finite ATR contributions', () => {
    const source = bars([10, 12, 11, 15])
    const custom = value(
      AVERAGE_TRUE_RANGE.calculate(source, { period: 3 }),
      'atr',
    )
    expect(custom.slice(0, 2)).toEqual([null, null])
    expect(custom[2]).toBeCloseTo(7 / 3)
    expect(custom[3]).toBeCloseTo(29 / 9)
    const overflowing = [
      { ...bars([1])[0]!, high: 1e308, low: -1e308 },
      { ...bars([10])[0]!, high: 12, low: 8 },
      { ...bars([12])[0]!, high: 14, low: 10 },
    ]
    expect(
      value(AVERAGE_TRUE_RANGE.calculate(overflowing, { period: 2 }), 'atr'),
    ).toEqual([null, null, 4])
  })

  it('calculates directional indicators and ADX with Wilder smoothing', () => {
    const source = [
      { ...bars([5])[0]!, high: 10, low: 0, close: 5 },
      { ...bars([11])[0]!, high: 12, low: 1, close: 11 },
      { ...bars([3])[0]!, high: 13, low: 2, close: 3 },
      { ...bars([2])[0]!, high: 12, low: 1, close: 2 },
      { ...bars([1])[0]!, high: 11, low: 0, close: 1 },
    ]
    const result = AVERAGE_DIRECTIONAL_INDEX.calculate(source, { period: 2 })
    expect(value(result, 'adx').slice(0, 2)).toEqual([null, null])
    expect(value(result, 'plusDI')[1]).toBeCloseTo(200 / 21)
    expect(value(result, 'minusDI')[1]).toBe(0)
    expect(value(result, 'adx')[2]).toBeCloseTo(100)
    expect(value(result, 'plusDI')[3]).toBeCloseTo(100 / 21.75)
    expect(value(result, 'minusDI')[3]).toBeCloseTo(100 / 21.75)
    expect(value(result, 'adx')[3]).toBeCloseTo(50)
  })

  it('assigns zero directional movement to ties and flat bars', () => {
    const tie = [
      { ...bars([7])[0]!, high: 10, low: 5, close: 7 },
      { ...bars([8])[0]!, high: 12, low: 3, close: 8 },
      { ...bars([8])[0]!, high: 12, low: 3, close: 8 },
    ]
    const tied = AVERAGE_DIRECTIONAL_INDEX.calculate(tie, { period: 2 })
    expect(value(tied, 'plusDI')[1]).toBe(0)
    expect(value(tied, 'minusDI')[1]).toBe(0)
    expect(value(tied, 'adx')[2]).toBe(0)

    const flat = [0, 1, 2].map((index) => ({
      ...bars([5])[0]!,
      time: index * 60_000,
      high: 5,
      low: 5,
      close: 5,
    }))
    const neutral = AVERAGE_DIRECTIONAL_INDEX.calculate(flat, { period: 2 })
    expect(value(neutral, 'plusDI')[2]).toBe(0)
    expect(value(neutral, 'minusDI')[2]).toBe(0)
    expect(value(neutral, 'adx')[2]).toBe(0)
  })

  it('restarts ADX warm-up after invalid OHLC and guards non-finite ranges', () => {
    const source = [
      { ...bars([5])[0]!, high: 10, low: 0, close: 5 },
      { ...bars([11])[0]!, high: 12, low: 1, close: 11 },
      { ...bars([3])[0]!, high: 13, low: 2, close: Number.NaN },
      { ...bars([5])[0]!, high: 10, low: 0, close: 5 },
      { ...bars([11])[0]!, high: 12, low: 1, close: 11 },
      { ...bars([3])[0]!, high: 13, low: 2, close: 3 },
    ]
    const result = AVERAGE_DIRECTIONAL_INDEX.calculate(source, { period: 2 })
    expect(value(result, 'adx').slice(2, 5)).toEqual([null, null, null])
    expect(value(result, 'plusDI')[4]).toBeCloseTo(200 / 21)
    expect(value(result, 'adx')[5]).toBeCloseTo(100)

    const extreme = [
      { ...bars([0])[0]!, high: 1e308, low: -1e308, close: 0 },
      { ...bars([10])[0]!, high: 12, low: 8, close: 10 },
      { ...bars([13])[0]!, high: 14, low: 9, close: 13 },
      { ...bars([10])[0]!, high: 15, low: 9, close: 10 },
    ]
    const finite = AVERAGE_DIRECTIONAL_INDEX.calculate(extreme, { period: 2 })
    for (const plot of ['adx', 'plusDI', 'minusDI'])
      for (const item of value(finite, plot))
        expect(item === null || Number.isFinite(item)).toBe(true)
  })

  it('calculates Vortex +VI and −VI from movement and true-range sums', () => {
    const source = [
      { ...bars([9])[0]!, high: 10, low: 8, close: 9 },
      { ...bars([11])[0]!, high: 12, low: 9, close: 11 },
      { ...bars([8])[0]!, high: 13, low: 7, close: 8 },
    ]
    const oneBar = VORTEX.calculate(source.slice(0, 2), { period: 1 })
    expect(value(oneBar, 'plusVI')).toEqual([null, 4 / 3])
    expect(value(oneBar, 'minusVI')).toEqual([null, 1 / 3])
    const twoBars = VORTEX.calculate(source, { period: 2 })
    expect(value(twoBars, 'plusVI').slice(0, 2)).toEqual([null, null])
    expect(value(twoBars, 'plusVI')[2]).toBeCloseTo(8 / 9)
    expect(value(twoBars, 'minusVI')[2]).toBeCloseTo(6 / 9)
  })

  it('restarts Vortex warm-up after invalid OHLC and nulls zero-range windows', () => {
    const source = [
      { ...bars([9])[0]!, high: 10, low: 8, close: 9 },
      { ...bars([11])[0]!, high: 12, low: 9, close: 11 },
      { ...bars([8])[0]!, high: 13, low: 7, close: Number.NaN },
      { ...bars([9])[0]!, high: 10, low: 8, close: 9 },
      { ...bars([11])[0]!, high: 12, low: 9, close: 11 },
      { ...bars([8])[0]!, high: 13, low: 7, close: 8 },
      { ...bars([7])[0]!, high: 12, low: 6, close: 7 },
    ]
    const recovered = VORTEX.calculate(source, { period: 2 })
    expect(value(recovered, 'plusVI').slice(3, 5)).toEqual([null, null])
    expect(value(recovered, 'plusVI')[5]).not.toBeNull()
    const flat = [0, 1, 2].map((index) => ({
      ...bars([5])[0]!,
      time: index * 60_000,
      high: 5,
      low: 5,
      close: 5,
    }))
    const neutral = VORTEX.calculate(flat, { period: 1 })
    expect(value(neutral, 'plusVI')).toEqual([null, null, null])
    expect(value(neutral, 'minusVI')).toEqual([null, null, null])
  })

  it('keeps Vortex outputs finite through true-range overflow recovery', () => {
    const source = [
      { ...bars([0])[0]!, high: 1e308, low: -1e308, close: 0 },
      { ...bars([9])[0]!, high: 10, low: 8, close: 9 },
      { ...bars([11])[0]!, high: 12, low: 9, close: 11 },
    ]
    const result = VORTEX.calculate(source, { period: 1 })
    for (const plot of ['plusVI', 'minusVI'])
      for (const item of value(result, plot))
        expect(item === null || Number.isFinite(item)).toBe(true)
  })

  it('calculates CCI from Typical Price and mean absolute deviation', () => {
    const source = bars([1, 2, 3, 0])
    const result = COMMODITY_CHANNEL_INDEX.calculate(source, { period: 3 })
    expect(value(result, 'cci').slice(0, 2)).toEqual([null, null])
    expect(value(result, 'cci')[2]).toBeCloseTo(100)
    expect(value(result, 'cci')[3]).toBeCloseTo(-100)
  })

  it('returns zero for zero mean deviation and recovers after invalid OHLC', () => {
    const flat = bars([5, 5, 5, 5])
    expect(
      value(COMMODITY_CHANNEL_INDEX.calculate(flat, { period: 3 }), 'cci'),
    ).toEqual([null, null, 0, 0])
    const invalid = bars([1, 2, Number.NaN, 4, 5, 7])
    const values = value(
      COMMODITY_CHANNEL_INDEX.calculate(invalid, { period: 2 }),
      'cci',
    )
    expect(values.slice(0, 4)).toEqual([null, 66.66666666666667, null, null])
    expect(values[4]).toBeCloseTo(200 / 3)
    expect(values[5]).toBeCloseTo(200 / 3)
  })

  it('preserves CCI values beyond the ±100 guide levels', () => {
    const result = COMMODITY_CHANNEL_INDEX.calculate(bars([0, 0, 0, 100]), {
      period: 4,
    })
    expect(value(result, 'cci')[3]).toBeCloseTo(400 / 3)
  })

  it('calculates ROC percent change from the lagged close', () => {
    const source = bars([10, 11, 12, 0, 15, 20])
    const result = RATE_OF_CHANGE.calculate(source, { period: 2 })
    expect(value(result, 'roc').slice(0, 2)).toEqual([null, null])
    expect(value(result, 'roc')[2]).toBeCloseTo(20)
    expect(value(result, 'roc')[3]).toBe(-100)
    expect(value(result, 'roc')[4]).toBeCloseTo(25)
    expect(value(result, 'roc')[5]).toBeNull()
  })

  it('returns null for ROC windows with invalid or zero base closes', () => {
    const source = bars([10, Number.NaN, 12, 0, 15, 16])
    const result = RATE_OF_CHANGE.calculate(source, { period: 2 })
    expect(value(result, 'roc').slice(0, 2)).toEqual([null, null])
    expect(value(result, 'roc')[2]).toBeCloseTo(20)
    expect(value(result, 'roc').slice(3)).toEqual([null, 25, null])
  })

  it('keeps ROC finite for large finite close values', () => {
    const result = RATE_OF_CHANGE.calculate(bars([-1e308, 1e308]), {
      period: 1,
    })
    expect(value(result, 'roc')[1]).toBe(-200)
  })

  it('classifies MFI money flow and calculates the positive/negative ratio', () => {
    const mixed = bars([10, 12, 9])
    mixed[1]!.volume = 2
    mixed[2]!.volume = 3
    const rising = bars([10, 12, 15])
    const falling = bars([15, 12, 10])
    const flat = bars([5, 5, 5])
    expect(
      value(MONEY_FLOW_INDEX.calculate(mixed, { period: 2 }), 'mfi')[2],
    ).toBeCloseTo((100 * 24) / 51)
    expect(
      value(MONEY_FLOW_INDEX.calculate(rising, { period: 2 }), 'mfi')[2],
    ).toBe(100)
    expect(
      value(MONEY_FLOW_INDEX.calculate(falling, { period: 2 }), 'mfi')[2],
    ).toBe(0)
    expect(
      value(MONEY_FLOW_INDEX.calculate(flat, { period: 2 }), 'mfi'),
    ).toEqual([null, null, 50])
  })

  it('restarts MFI warm-up after invalid bars and recovers on full flow windows', () => {
    const source = bars([10, 12, Number.NaN, 8, 9, 7])
    const values = value(
      MONEY_FLOW_INDEX.calculate(source, { period: 2 }),
      'mfi',
    )
    expect(values.slice(0, 5)).toEqual([null, null, null, null, null])
    expect(values[5]).toBeCloseTo((100 * 45) / 87)
    const invalidVolume = bars([10, 11, 12, 13])
    invalidVolume[1]!.volume = Number.NaN
    expect(
      value(MONEY_FLOW_INDEX.calculate(invalidVolume, { period: 1 }), 'mfi'),
    ).toEqual([null, null, null, 100])
  })

  it('accumulates OBV by close direction and carries the total across invalid bars', () => {
    const source = bars([10, 12, 12, 9, Number.NaN, 8, 10])
    const values = value(ON_BALANCE_VOLUME.calculate(source, {}), 'obv')
    expect(values).toEqual([0, 2, 2, -2, null, -2, 5])
  })

  it('resets OBV to zero after cumulative overflow', () => {
    const source = [
      { ...bars([10])[0]!, volume: 0 },
      { ...bars([11])[0]!, volume: 1e308 },
      { ...bars([12])[0]!, volume: 1e308 },
      { ...bars([13])[0]!, volume: 5 },
    ]
    expect(ON_BALANCE_VOLUME.calculate(source, {})).toEqual([
      expect.objectContaining({ values: { obv: 0 } }),
      expect.objectContaining({ values: { obv: 1e308 } }),
      expect.objectContaining({ values: { obv: null } }),
      expect.objectContaining({ values: { obv: 0 } }),
    ])
  })

  it('calculates PVT from close-to-close percentage changes and volume', () => {
    const source = bars([100, 110, 99]).map((bar) => ({
      ...bar,
      volume: 100,
    }))
    expect(value(PRICE_VOLUME_TREND.calculate(source, {}), 'pvt')).toEqual([
      0, 10, 0,
    ])
  })

  it('preserves PVT total over invalid bars and handles zero reference closes', () => {
    const source = bars([100, 110, Number.NaN, 120, 0, 10, 20]).map((bar) => ({
      ...bar,
      volume: 100,
    }))
    expect(value(PRICE_VOLUME_TREND.calculate(source, {}), 'pvt')).toEqual([
      0,
      10,
      null,
      10,
      -90,
      null,
      10,
    ])
  })

  it('resets PVT after invalid volume and arithmetic overflow', () => {
    const source = [
      { ...bars([100])[0]!, volume: 10 },
      { ...bars([110])[0]!, volume: Number.NaN },
      { ...bars([120])[0]!, volume: 10 },
      { ...bars([130])[0]!, volume: 10 },
      { ...bars([1])[0]!, volume: 10 },
      { ...bars([1e308])[0]!, volume: 1e308 },
      { ...bars([5])[0]!, volume: 10 },
    ]
    const output = value(PRICE_VOLUME_TREND.calculate(source, {}), 'pvt')
    expect(output[3]).toBeCloseTo(5 / 6)
    expect(output[4]).toBeCloseTo(5 / 6 - 129 / 13)
    expect(output[5]).toBeNull()
    expect(output[6]).toBe(0)
  })

  it('calculates ADL from close location within each bar range', () => {
    const source = [
      { ...bars([10])[0]!, high: 10, low: 0, close: 10, volume: 100 },
      { ...bars([7])[0]!, high: 12, low: 2, close: 7, volume: 200 },
      { ...bars([0])[0]!, high: 10, low: 0, close: 0, volume: 50 },
      { ...bars([5])[0]!, high: 5, low: 5, close: 5, volume: 99 },
      { ...bars([5])[0]!, high: 10, low: 0, close: 5, volume: Number.NaN },
      { ...bars([5])[0]!, high: 10, low: 0, close: 5, volume: 100 },
    ]
    expect(
      value(ACCUMULATION_DISTRIBUTION.calculate(source, {}), 'adl'),
    ).toEqual([100, 100, 50, 50, null, 50])
  })

  it('resets ADL after cumulative overflow and resumes finite values', () => {
    const source = [
      ...Array.from({ length: 3 }, (_, index) => ({
        ...bars([10])[0]!,
        time: index * 60_000,
        high: 10,
        low: 0,
        close: 10,
        volume: 1e308,
      })),
    ]
    expect(
      value(ACCUMULATION_DISTRIBUTION.calculate(source, {}), 'adl'),
    ).toEqual([1e308, null, 1e308])
  })

  it('calculates Chaikin Oscillator as fast minus slow EMA of ADL', () => {
    const source = [
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 0, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 0, volume: 10 },
    ]
    const result = CHAIKIN_OSCILLATOR.calculate(source, { fast: 1, slow: 2 })
    const actual = value(result, 'chaikin')
    expect(actual[0]).toBeNull()
    expect(actual[1]).toBe(-5)
    expect(actual[2]).toBeCloseTo(5 / 3)
    expect(actual[3]).toBeCloseTo(-25 / 9)
  })

  it('restarts Chaikin EMA warm-up after invalid ADL data and orders periods', () => {
    const source = [
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: Number.NaN, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 0, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 10 },
    ]
    expect(
      value(
        CHAIKIN_OSCILLATOR.calculate(source, { fast: 2, slow: 1 }),
        'chaikin',
      ),
    ).toEqual([null, null, null, 5])
  })

  it('calculates Chaikin Volatility from EMA of high-low range', () => {
    const source = bars([1, 1, 1, 1, 1])
    const ranges = [2, 4, 6, 8, 10]
    source.forEach((bar, index) => {
      bar.high = ranges[index]!
      bar.low = 0
      bar.close = ranges[index]! / 2
    })
    const result = CHAIKIN_VOLATILITY.calculate(source, {
      length: 2,
      rocLength: 2,
    })
    expect(value(result, 'chaikinVolatility').slice(0, 3)).toEqual([
      null,
      null,
      null,
    ])
    expect(value(result, 'chaikinVolatility')[3]).toBeCloseTo((100 * 4) / 3)
    expect(value(result, 'chaikinVolatility')[4]).toBeCloseTo(80)

    const decreasing = bars([1, 1, 1, 1, 1])
    const fallingRanges = [10, 8, 6, 4, 2]
    decreasing.forEach((bar, index) => {
      bar.high = fallingRanges[index]!
      bar.low = 0
      bar.close = fallingRanges[index]! / 2
    })
    const falling = value(
      CHAIKIN_VOLATILITY.calculate(decreasing, {
        length: 2,
        rocLength: 2,
      }),
      'chaikinVolatility',
    )
    expect(falling[3]).toBeCloseTo((-100 * 4) / 9)
    expect(falling[4]).toBeCloseTo((-100 * 4) / 7)
  })

  it('handles zero reference EMA, invalid ranges and recovery', () => {
    const flat = bars([1, 1, 1, 1])
    flat.forEach((bar) => {
      bar.high = 10
      bar.low = 10
      bar.close = 10
    })
    expect(
      value(
        CHAIKIN_VOLATILITY.calculate(flat, { length: 1, rocLength: 1 }),
        'chaikinVolatility',
      ),
    ).toEqual([null, null, null, null])

    const source = bars([1, 1, 1, 1, 1, 1, 1])
    const ranges = [2, 4, Number.POSITIVE_INFINITY, 6, 8, 10, 12]
    source.forEach((bar, index) => {
      const range = ranges[index]!
      bar.high = index === 2 ? 1e308 : range
      bar.low = index === 2 ? -1e308 : 0
      bar.close = 1
    })
    const result = CHAIKIN_VOLATILITY.calculate(source, {
      length: 2,
      rocLength: 1,
    })
    const output = value(result, 'chaikinVolatility')
    expect(output.slice(0, 5)).toEqual(Array(5).fill(null))
    expect(output[5]).toBeCloseTo((100 * 2) / 7)
    expect(output[6]).toBeCloseTo((100 * 2) / 9)
    expect(output.every((item) => item === null || Number.isFinite(item))).toBe(
      true,
    )

    const inverted = bars([1, 1, 1, 1, 1, 1])
    const ordinaryRanges = [2, 4, 6, 8, 10, 12]
    inverted.forEach((bar, index) => {
      bar.high = ordinaryRanges[index]!
      bar.low = 0
      bar.close = 1
    })
    inverted[2]!.high = 0
    inverted[2]!.low = 10
    const recovered = value(
      CHAIKIN_VOLATILITY.calculate(inverted, { length: 2, rocLength: 1 }),
      'chaikinVolatility',
    )
    expect(recovered.slice(0, 5)).toEqual(Array(5).fill(null))
    expect(recovered[5]).toBeCloseTo((100 * 2) / 9)
  })

  it('calculates Chaikin Money Flow from rolling close-location volume', () => {
    const source = [
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 0, volume: 20 },
      { ...bars([1])[0]!, high: 10, low: 10, close: 10, volume: 30 },
    ]
    const result = CHAIKIN_MONEY_FLOW.calculate(source, { period: 2 })
    expect(value(result, 'cmf')[0]).toBeNull()
    expect(value(result, 'cmf')[1]).toBeCloseTo(-1 / 3)
    expect(value(result, 'cmf')[2]).toBeCloseTo(-0.4)
  })

  it('restarts CMF windows after invalid bars and leaves zero-volume windows blank', () => {
    const source = [
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 11, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 0, volume: 10 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 10 },
    ]
    expect(
      value(CHAIKIN_MONEY_FLOW.calculate(source, { period: 2 }), 'cmf'),
    ).toEqual([null, null, null, 0])
    expect(
      value(
        CHAIKIN_MONEY_FLOW.calculate(
          source.slice(0, 2).map((bar) => ({ ...bar, volume: 0 })),
          { period: 2 },
        ),
        'cmf',
      ),
    ).toEqual([null, null])
  })

  it('nulls overflowing CMF windows without poisoning later windows', () => {
    const source = [
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 1e308 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 1e308 },
      { ...bars([1])[0]!, high: 10, low: 0, close: 10, volume: 1 },
    ]
    expect(
      value(CHAIKIN_MONEY_FLOW.calculate(source, { period: 2 }), 'cmf'),
    ).toEqual([null, null, 1])
  })

  it('calculates Elder Force Index as close change times volume with EMA smoothing', () => {
    const source = bars([10, 12, 9, 11, 10]).map((bar) => ({
      ...bar,
      volume: 2,
    }))
    const result = ELDER_FORCE_INDEX.calculate(source, { period: 2 })
    const values = value(result, 'forceIndex')
    expect(values[0]).toBeNull()
    expect(values[1]).toBeNull()
    expect(values[2]).toBe(-1)
    expect(values[3]).toBeCloseTo(7 / 3)
    expect(values[4]).toBeCloseTo(-5 / 9)
  })

  it('restarts Force Index EMA warm-up after invalid input and force overflow', () => {
    const gap = ELDER_FORCE_INDEX.calculate(
      bars([10, 12, 9, Number.NaN, 8, 11, 10]).map((bar) => ({
        ...bar,
        volume: 2,
      })),
      { period: 2 },
    )
    expect(value(gap, 'forceIndex')).toEqual([
      null,
      null,
      -1,
      null,
      null,
      null,
      2,
    ])
    const overflow = ELDER_FORCE_INDEX.calculate(
      [
        { ...bars([1])[0]!, volume: 1 },
        { ...bars([1])[0]!, close: 3, volume: 1e308 },
        { ...bars([1])[0]!, close: 4, volume: 1 },
        { ...bars([1])[0]!, close: 5, volume: 1 },
      ],
      { period: 1 },
    )
    expect(value(overflow, 'forceIndex')).toEqual([null, null, null, 1])
  })

  it('initializes SAR, accelerates toward extremes, and reverses the trend', () => {
    const source = [
      { ...bars([10])[0]!, high: 11, low: 9 },
      { ...bars([12])[0]!, high: 13, low: 10 },
      { ...bars([13])[0]!, high: 14, low: 12 },
      { ...bars([14])[0]!, high: 15, low: 11 },
      { ...bars([9])[0]!, high: 16, low: 8 },
    ]
    const values = value(
      PARABOLIC_SAR.calculate(source, { step: 0.02, maximum: 0.2 }),
      'sar',
    )
    expect(values[0]).toBeNull()
    expect(values[1]).toBe(9)
    expect(values[2]).toBe(9)
    expect(values[3]).toBeCloseTo(9.2)
    expect(values[4]).toBe(15)
  })

  it('uses custom acceleration settings and restarts after invalid OHLC', () => {
    const custom = PARABOLIC_SAR.calculate(
      [
        { ...bars([10])[0]!, high: 11, low: 9 },
        { ...bars([12])[0]!, high: 13, low: 10 },
        { ...bars([13])[0]!, high: 14, low: 12 },
        { ...bars([14])[0]!, high: 15, low: 11 },
      ],
      { step: 0.1, maximum: 0.2 },
    )
    expect(value(custom, 'sar')[2]).toBe(9)
    expect(value(custom, 'sar')[3]).toBe(10)
    const gap = PARABOLIC_SAR.calculate(bars([10, 12, Number.NaN, 8, 7, 6]), {
      step: 0.02,
      maximum: 0.2,
    })
    expect(value(gap, 'sar')).toEqual([null, 9, null, null, 9, 9])
  })

  it('calculates an SMA and EMA with the full-SMA seed', () => {
    const source = bars([1, 2, 3, 4, 5])
    const average = SMA.calculate(source, { period: 3 })
    const exponential = EMA.calculate(source, { period: 3 })
    expect(value(average, 'sma')).toEqual([null, null, 2, 3, 4])
    expect(value(exponential, 'ema')).toEqual([null, null, 2, 3, 4])
  })

  it('calculates HMA using newer-heavy WMA stages and rounded component periods', () => {
    const lengthFour = HULL_MOVING_AVERAGE.calculate(bars([1, 2, 3, 4, 5, 6]), {
      period: 4,
    })
    expect(value(lengthFour, 'hma')).toEqual([null, null, null, null, 5, 6])

    const lengthFive = HULL_MOVING_AVERAGE.calculate(
      bars([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
      { period: 5 },
    )
    const roundedPeriods = value(lengthFive, 'hma')
    expect(roundedPeriods.slice(0, 5)).toEqual([null, null, null, null, null])
    for (const [index, expected] of [
      17 / 3,
      20 / 3,
      23 / 3,
      26 / 3,
      29 / 3,
    ].entries())
      expect(roundedPeriods[index + 5]).toBeCloseTo(expected)
  })

  it('seeds KAMA with SMA and applies the adaptive smoothing formula', () => {
    const result = KAUFMAN_ADAPTIVE_MOVING_AVERAGE.calculate(bars([1, 2, 3]), {
      period: 2,
      fast: 1,
      slow: 3,
    })
    expect(value(result, 'kama')).toEqual([null, 1.5, 3])

    const inefficient = KAUFMAN_ADAPTIVE_MOVING_AVERAGE.calculate(
      bars([0, 10, 9]),
      { period: 2, fast: 1, slow: 3 },
    )
    const er = 9 / 11
    const sc = (er * (1 - 0.5) + 0.5) ** 2
    expect(value(inefficient, 'kama')[2]).toBeCloseTo(5 + sc * 4)
  })

  it('keeps flat KAMA stable and restarts after invalid closes', () => {
    const flat = KAUFMAN_ADAPTIVE_MOVING_AVERAGE.calculate(bars([5, 5, 5, 5]), {
      period: 2,
      fast: 1,
      slow: 3,
    })
    expect(value(flat, 'kama')).toEqual([null, 5, 5, 5])

    const recovered = KAUFMAN_ADAPTIVE_MOVING_AVERAGE.calculate(
      bars([1, 3, Number.NaN, 5, 7, 8, 9]),
      { period: 2, fast: 1, slow: 3 },
    )
    expect(value(recovered, 'kama')).toEqual([null, 2, null, null, 6, 8, 9])
  })

  it('leaves KAMA blank for fast/slow ordering errors and recovers from overflow', () => {
    const invalidPeriods = KAUFMAN_ADAPTIVE_MOVING_AVERAGE.calculate(
      bars([1, 2, 3]),
      { period: 2, fast: 3, slow: 2 },
    )
    expect(value(invalidPeriods, 'kama')).toEqual([null, null, null])
    const overflow = KAUFMAN_ADAPTIVE_MOVING_AVERAGE.calculate(
      bars([-1e308, 1e308, 1e308]),
      { period: 1, fast: 1, slow: 3 },
    )
    expect(value(overflow, 'kama')).toEqual([-1e308, null, 1e308])
  })

  it('recovers HMA only after all stages warm up after an invalid close', () => {
    const result = HULL_MOVING_AVERAGE.calculate(
      bars([1, 2, 3, Number.NaN, 5, 6, 7, 8, 9, 10]),
      { period: 3 },
    )
    const hma = value(result, 'hma')
    expect(hma.slice(3, 7)).toEqual([null, null, null, null])
    expect(hma[7]).not.toBeNull()
  })

  it('leaves HMA windows blank when weighted sums overflow', () => {
    const result = HULL_MOVING_AVERAGE.calculate(
      bars([1e308, 1e308, 1e308, 1e308]),
      {
        period: 3,
      },
    )
    expect(value(result, 'hma')).toEqual([null, null, null, null])
  })

  it('calculates VWMA from rolling close-volume products', () => {
    const result = VOLUME_WEIGHTED_MOVING_AVERAGE.calculate(
      bars([10, 20, 30]),
      {
        period: 2,
      },
    )
    expect(value(result, 'vwma')).toEqual([null, 50 / 3, 26])
  })

  it('returns gaps for invalid and zero-volume VWMA windows and recovers', () => {
    const result = VOLUME_WEIGHTED_MOVING_AVERAGE.calculate(
      bars([10, 20, 30, 40]).map((bar, index) => ({
        ...bar,
        volume: [1, -1, 2, 2][index]!,
      })),
      { period: 2 },
    )
    expect(value(result, 'vwma')).toEqual([null, null, null, 35])

    const zero = VOLUME_WEIGHTED_MOVING_AVERAGE.calculate(
      bars([10, 20]).map((bar) => ({ ...bar, volume: 0 })),
      { period: 2 },
    )
    expect(value(zero, 'vwma')).toEqual([null, null])

    const overflow = VOLUME_WEIGHTED_MOVING_AVERAGE.calculate(
      [
        { ...bars([1])[0]!, close: 1e308, volume: 10 },
        { ...bars([2])[0]!, close: 2, volume: 1 },
      ],
      { period: 1 },
    )
    expect(value(overflow, 'vwma')).toEqual([null, 2])
  })

  it('calculates VWAP from cumulative HLC3 and volume by exchange-local date', () => {
    const rows = [
      ['2026-01-02T00:00:00Z', 10, 1],
      ['2026-01-02T04:00:00Z', 20, 3],
      ['2026-01-02T05:00:00Z', 30, 1],
    ].map(([time, close, volume]) => ({
      time: Date.parse(String(time)),
      open: Number(close),
      high: Number(close) + 1,
      low: Number(close) - 1,
      close: Number(close),
      volume: Number(volume),
    }))
    const result = VWAP.calculate(rows, {}, { timeZone: 'America/New_York' })
    expect(value(result, 'vwap')).toEqual([10, 17.5, 30])
  })

  it('resets VWAP in the first aggregate bucket containing the regular open', () => {
    const rows = [
      ['2026-01-05T14:00:00Z', 10, 1],
      ['2026-01-05T15:00:00Z', 20, 3],
      ['2026-01-06T14:00:00Z', 30, 1],
    ].map(([time, close, volume]) => ({
      time: Date.parse(String(time)),
      open: Number(close),
      high: Number(close) + 1,
      low: Number(close) - 1,
      close: Number(close),
      volume: Number(volume),
    }))
    const result = VWAP.calculate(
      rows,
      {},
      {
        timeZone: 'America/New_York',
        session: '0930-1600:23456',
        sessionMode: 'regular',
        intervalDurationMs: 60 * 60_000,
      },
    )
    expect(value(result, 'vwap')).toEqual([10, 17.5, 30])
  })

  it('uses the supplied extended-session opening in Extended mode', () => {
    const rows = [
      ['2026-01-05T09:00:00Z', 10, 1],
      ['2026-01-05T10:00:00Z', 20, 3],
      ['2026-01-06T09:00:00Z', 30, 1],
    ].map(([time, close, volume]) => ({
      time: Date.parse(String(time)),
      open: Number(close),
      high: Number(close) + 1,
      low: Number(close) - 1,
      close: Number(close),
      volume: Number(volume),
    }))
    const result = VWAP.calculate(
      rows,
      {},
      {
        timeZone: 'America/New_York',
        session: '0400-2000:23456',
        sessionMode: 'extended',
        intervalDurationMs: 60 * 60_000,
      },
    )
    expect(value(result, 'vwap')).toEqual([10, 17.5, 30])
  })

  it('falls back to UTC and handles invalid bars and zero volume', () => {
    const rows = [
      { ...bars([10])[0]!, time: Date.UTC(2026, 0, 1, 23), volume: 1 },
      { ...bars([20])[0]!, time: Date.UTC(2026, 0, 1, 23, 30), high: Infinity },
      { ...bars([30])[0]!, time: Date.UTC(2026, 0, 1, 23, 45), volume: 0 },
      { ...bars([40])[0]!, time: Date.UTC(2026, 0, 2), volume: 1 },
    ]
    const result = VWAP.calculate(rows, {}, { timeZone: 'Invalid/Zone' })
    expect(value(result, 'vwap')).toEqual([10, null, 10, 40])
    const extended = VWAP.calculate(
      rows,
      {},
      {
        timeZone: 'UTC',
        sessionMode: 'extended',
      },
    )
    expect(value(extended, 'vwap')).toEqual([10, null, 10, 40])
  })

  it('keeps VWAP blank after cumulative overflow until the next local date', () => {
    const overflow = {
      ...bars([1])[0]!,
      time: Date.UTC(2026, 0, 1, 23),
      open: 1e308,
      high: 1e308,
      low: 1e308,
      close: 1e308,
      volume: 10,
    }
    const sameDay = { ...bars([20])[0]!, time: Date.UTC(2026, 0, 1, 23, 30) }
    const nextDay = { ...bars([30])[0]!, time: Date.UTC(2026, 0, 2) }
    const result = VWAP.calculate([overflow, sameDay, nextDay], {}, {})
    expect(value(result, 'vwap')).toEqual([null, null, 30])
  })

  it('calculates seven Pivot Points from the previous exchange-local date', () => {
    const row = (
      time: string,
      open: number,
      high: number,
      low: number,
      close: number,
    ) => ({
      time: Date.parse(time),
      open,
      high,
      low,
      close,
      volume: 1,
    })
    const source = [
      row('2026-01-05T22:00:00Z', 10, 14, 8, 12),
      row('2026-01-06T02:00:00Z', 12, 18, 5, 16),
      row('2026-01-06T05:00:00Z', 14, 20, 12, 14),
      row('2026-01-06T06:00:00Z', 14, 16, 13, 15),
    ]
    const result = PIVOT_POINTS_STANDARD.calculate(
      source,
      {},
      {
        timeZone: 'America/New_York',
      },
    )
    const expected = {
      pivot: 13,
      r1: 21,
      s1: 8,
      r2: 26,
      s2: 0,
      r3: 34,
      s3: -5,
    }
    for (const plot of Object.keys(expected)) {
      expect(value(result, plot).slice(0, 2)).toEqual([null, null])
      expect(value(result, plot)[2]).toBeCloseTo(
        expected[plot as keyof typeof expected],
      )
      expect(value(result, plot)[3]).toBeCloseTo(
        expected[plot as keyof typeof expected],
      )
    }
    const utc = PIVOT_POINTS_STANDARD.calculate(source, {}, { timeZone: 'UTC' })
    expect(value(utc, 'pivot')[1]).toBeCloseTo(34 / 3)
    const invalidZone = PIVOT_POINTS_STANDARD.calculate(
      source,
      {},
      {
        timeZone: 'Invalid/Zone',
      },
    )
    expect(value(invalidZone, 'pivot')[1]).toBeCloseTo(34 / 3)
  })

  it('skips invalid HLC, empty dates, and overflowed pivot sets', () => {
    const row = (time: string, high: number, low: number, close: number) => ({
      time: Date.parse(time),
      open: close,
      high,
      low,
      close,
      volume: 1,
    })
    const source = [
      row('2026-01-05T14:30:00Z', 12, 8, 10),
      row('2026-01-05T15:00:00Z', Number.NaN, 1, 10),
      row('2026-01-06T14:30:00Z', Number.NaN, 1, 10),
      row('2026-01-07T14:30:00Z', 14, 9, 12),
      row('2026-01-08T14:30:00Z', 1e308, -1e308, 0),
      row('2026-01-09T14:30:00Z', 20, 10, 15),
    ]
    const result = PIVOT_POINTS_STANDARD.calculate(
      source,
      {},
      { timeZone: 'UTC' },
    )
    expect(value(result, 'pivot').slice(0, 3)).toEqual([null, null, 10])
    expect(value(result, 'pivot')[3]).toBeCloseTo(10)
    expect(value(result, 'pivot')[4]).toBeCloseTo(35 / 3)
    for (const plot of PIVOT_POINTS_STANDARD.plots.map(({ id }) => id))
      expect(value(result, plot)[5]).toBeNull()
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

  it('calculates TSI from double-smoothed momentum and returns neutral on flat data', () => {
    const result = TRUE_STRENGTH_INDEX.calculate(bars([10, 12, 9, 9, 11]), {
      long: 1,
      short: 1,
      signal: 1,
    })
    expect(value(result, 'tsi')).toEqual([null, 100, -100, 0, 100])
    expect(value(result, 'signal')).toEqual([null, 100, -100, 0, 100])
    const flat = TRUE_STRENGTH_INDEX.calculate(bars([10, 10, 10, 10]), {
      long: 1,
      short: 1,
      signal: 2,
    })
    expect(value(flat, 'tsi')).toEqual([null, 0, 0, 0])
    expect(value(flat, 'signal')).toEqual([null, null, 0, 0])
  })

  it('calculates Ultimate Oscillator from 7/14/28 weighted pressure ratios', () => {
    const source = [
      { ...bars([11])[0]!, high: 12, low: 8, close: 11 },
      { ...bars([12])[0]!, high: 13, low: 9, close: 12 },
      { ...bars([10])[0]!, high: 11, low: 9, close: 10 },
    ]
    const result = ULTIMATE_OSCILLATOR.calculate(source, {
      shortPeriod: 1,
      mediumPeriod: 2,
      longPeriod: 3,
    })
    expect(value(result, 'ultimateOscillator').slice(0, 2)).toEqual([
      null,
      null,
    ])
    expect(value(result, 'ultimateOscillator')[2]).toBeCloseTo(
      (100 * (4 / 3 + 8 / 7 + 7 / 11)) / 7,
    )
  })

  it('calculates CMO from period gain/loss sums and returns neutral on flat windows', () => {
    const result = CHANDE_MOMENTUM_OSCILLATOR.calculate(
      bars([10, 12, 9, 9, 12]),
      {
        period: 2,
      },
    )
    expect(value(result, 'cmo')).toEqual([null, null, -20, -100, 100])
    const flat = CHANDE_MOMENTUM_OSCILLATOR.calculate(bars([10, 10, 10, 10]), {
      period: 2,
    })
    expect(value(flat, 'cmo')).toEqual([null, null, 0, 0])
  })

  it('restarts CMO window after invalid closes and emits bounded values', () => {
    const result = CHANDE_MOMENTUM_OSCILLATOR.calculate(
      bars([10, 12, Number.NaN, 14, 16, 15, 17]),
      { period: 2 },
    )
    expect(value(result, 'cmo')).toEqual([
      null,
      null,
      null,
      null,
      null,
      100 / 3,
      100 / 3,
    ])
    for (const item of value(result, 'cmo'))
      if (item !== null) expect(item).toBeGreaterThanOrEqual(-100)
    for (const item of value(result, 'cmo'))
      if (item !== null) expect(item).toBeLessThanOrEqual(100)
  })

  it('leaves overflowing CMO close changes blank and recovers from the next close', () => {
    const result = CHANDE_MOMENTUM_OSCILLATOR.calculate(
      bars([-1e308, 1e308, 1e308, 1e308]),
      { period: 1 },
    )
    expect(value(result, 'cmo')).toEqual([null, null, 0, 0])
  })

  it('calculates CHOP from period true range over the high-low span', () => {
    const source = [
      { ...bars([11])[0]!, high: 12, low: 8, close: 11 },
      { ...bars([12])[0]!, high: 13, low: 9, close: 12 },
    ]
    const result = CHOPPINESS_INDEX.calculate(source, { period: 2 })
    expect(value(result, 'choppiness')[0]).toBeNull()
    expect(value(result, 'choppiness')[1]).toBeCloseTo(
      (100 * Math.log10(8 / 5)) / Math.log10(2),
    )
  })

  it('keeps CHOP blank for zero spans and recovers after invalid OHLC', () => {
    const flat = [0, 1].map((index) => ({
      ...bars([10])[0]!,
      time: index * 60_000,
      open: 10,
      high: 10,
      low: 10,
      close: 10,
    }))
    expect(
      value(CHOPPINESS_INDEX.calculate(flat, { period: 2 }), 'choppiness'),
    ).toEqual([null, null])

    const source = [
      { ...bars([11])[0]!, high: 12, low: 8, close: 11 },
      { ...bars([12])[0]!, high: 13, low: 9, close: 12 },
      { ...bars([Number.NaN])[0]!, high: 11, low: 9, close: Number.NaN },
      { ...bars([14])[0]!, high: 15, low: 11, close: 14 },
      { ...bars([13])[0]!, high: 14, low: 10, close: 13 },
    ]
    const values = value(
      CHOPPINESS_INDEX.calculate(source, { period: 2 }),
      'choppiness',
    )
    expect(values.slice(0, 4)).toEqual([null, expect.any(Number), null, null])
    expect(values[4]).not.toBeNull()
    for (const item of values)
      if (item !== null) {
        expect(item).toBeGreaterThanOrEqual(0)
        expect(item).toBeLessThanOrEqual(100)
      }
  })

  it('guards CHOP true-range overflow and enforces a two-bar minimum', () => {
    const overflow = [0, 1].map((index) => ({
      ...bars([0])[0]!,
      time: index * 60_000,
      open: 0,
      high: 1e308,
      low: -1e308,
      close: 0,
    }))
    expect(
      value(CHOPPINESS_INDEX.calculate(overflow, { period: 2 }), 'choppiness'),
    ).toEqual([null, null])
    expect(
      value(
        CHOPPINESS_INDEX.calculate(
          [
            { ...bars([11])[0]!, high: 12, low: 8, close: 11 },
            { ...bars([12])[0]!, high: 13, low: 9, close: 12 },
          ],
          { period: 1 },
        ),
        'choppiness',
      )[1],
    ).not.toBeNull()
  })

  it('uses first-bar range, neutralizes flat windows and recovers after invalid OHLC', () => {
    const flat = [0, 1, 2].map((index) => ({
      ...bars([10])[0]!,
      time: index * 60_000,
      open: 10,
      high: 10,
      low: 10,
      close: 10,
    }))
    expect(
      value(
        ULTIMATE_OSCILLATOR.calculate(flat, {
          shortPeriod: 1,
          mediumPeriod: 2,
          longPeriod: 3,
        }),
        'ultimateOscillator',
      ),
    ).toEqual([null, null, 0])

    const source = [
      { ...bars([11])[0]!, high: 12, low: 8, close: 11 },
      { ...bars([12])[0]!, high: 13, low: 9, close: 12 },
      { ...bars([Number.NaN])[0]!, high: 11, low: 9, close: Number.NaN },
      { ...bars([14])[0]!, high: 15, low: 11, close: 14 },
      { ...bars([13])[0]!, high: 14, low: 10, close: 13 },
      { ...bars([12])[0]!, high: 13, low: 9, close: 12 },
    ]
    const recovered = value(
      ULTIMATE_OSCILLATOR.calculate(source, {
        shortPeriod: 1,
        mediumPeriod: 2,
        longPeriod: 3,
      }),
      'ultimateOscillator',
    )
    expect(recovered.slice(0, 5)).toEqual([null, null, null, null, null])
    expect(recovered[5]).not.toBeNull()
  })

  it('restarts TSI double smoothing and signal warm-up after invalid close data', () => {
    const result = TRUE_STRENGTH_INDEX.calculate(
      bars([1, 2, 3, Number.NaN, 5, 6, 7, 8, 9, 10, 11]),
      { long: 2, short: 2, signal: 2 },
    )
    const tsi = value(result, 'tsi')
    const signal = value(result, 'signal')
    expect(tsi.slice(0, 7)).toEqual([null, null, null, null, null, null, null])
    expect(tsi[7]).not.toBeNull()
    expect(signal[7]).toBeNull()
    expect(signal[8]).not.toBeNull()
  })

  it('keeps TSI and signal blank when smoothing arithmetic overflows', () => {
    const result = TRUE_STRENGTH_INDEX.calculate(
      bars([-1e308, 1e308, 1e308, 1e308, 1e308]),
      { long: 1, short: 1, signal: 1 },
    )
    for (const plot of ['tsi', 'signal'])
      expect(value(result, plot).slice(1)).toEqual([null, 0, 0, 0])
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

  it('calculates PPO, signal and histogram from the slow EMA percentage', () => {
    const result = PERCENTAGE_PRICE_OSCILLATOR.calculate(
      bars([10, 12, 14, 16, 18]),
      {
        fast: 1,
        slow: 2,
        signal: 2,
      },
    )
    const ppo = value(result, 'ppo')
    const signal = value(result, 'signal')
    const histogram = value(result, 'histogram')
    expect(ppo[0]).toBeNull()
    expect(ppo.slice(1)).toEqual([100 / 11, 100 / 13, 100 / 15, 100 / 17])
    expect(signal.slice(0, 2)).toEqual([null, null])
    expect(signal[2]).toBeCloseTo((100 / 11 + 100 / 13) / 2)
    expect(histogram[2]).toBeCloseTo(ppo[2]! - signal[2]!)
    expect(histogram[1]).toBeNull()
  })

  it('orders PPO periods and restarts its signal after zero denominator or invalid data', () => {
    const ordered = PERCENTAGE_PRICE_OSCILLATOR.calculate(
      bars([2, 4, 6, 8, 10]),
      {
        fast: 1,
        slow: 3,
        signal: 2,
      },
    )
    const reversed = PERCENTAGE_PRICE_OSCILLATOR.calculate(
      bars([2, 4, 6, 8, 10]),
      {
        fast: 3,
        slow: 1,
        signal: 2,
      },
    )
    expect(value(reversed, 'ppo')).toEqual(value(ordered, 'ppo'))

    const zero = PERCENTAGE_PRICE_OSCILLATOR.calculate(bars([0, 0, 0, 0]), {
      fast: 1,
      slow: 2,
      signal: 2,
    })
    expect(value(zero, 'ppo')).toEqual([null, null, null, null])

    const gap = PERCENTAGE_PRICE_OSCILLATOR.calculate(
      bars([10, 12, Number.NaN, 14, 16, 18, 20]),
      { fast: 1, slow: 2, signal: 2 },
    )
    expect(value(gap, 'ppo')).toEqual([
      null,
      100 / 11,
      null,
      null,
      100 / 15,
      100 / 17,
      100 / 19,
    ])
    expect(value(gap, 'signal')[4]).toBeNull()
    expect(value(gap, 'signal')[5]).not.toBeNull()
  })

  it('leaves PPO blank when its percentage calculation overflows', () => {
    const result = PERCENTAGE_PRICE_OSCILLATOR.calculate(
      bars([-1e307, -1e307, -1e307, -1e307, 1e307]),
      { fast: 1, slow: 5, signal: 1 },
    )
    expect(value(result, 'ppo')[4]).toBeNull()
    expect(value(result, 'signal')[4]).toBeNull()
    expect(value(result, 'histogram')[4]).toBeNull()
  })

  it('calculates TRIX as the percentage change of triple EMA', () => {
    const result = TRIX.calculate(bars([10, 11, 10, 12]), {
      period: 1,
      signal: 1,
    })
    expect(value(result, 'trix')).toEqual([null, 10, -100 / 11, 20])
    expect(value(result, 'signal')).toEqual([null, 10, -100 / 11, 20])
  })

  it('calculates AO as fast minus slow median-price simple averages', () => {
    const result = AWESOME_OSCILLATOR.calculate(bars([1, 2, 3, 4]), {
      fast: 2,
      slow: 3,
    })
    expect(value(result, 'ao')).toEqual([null, null, 0.5, 0.5])
    const flat = AWESOME_OSCILLATOR.calculate(bars([5, 5, 5]), {
      fast: 1,
      slow: 3,
    })
    expect(value(flat, 'ao')).toEqual([null, null, 0])
  })

  it('leaves AO blank for invalid windows, invalid period order and overflow', () => {
    const invalid = AWESOME_OSCILLATOR.calculate(
      bars([1, 2, Number.NaN, 4, 5, 6]),
      { fast: 2, slow: 3 },
    )
    expect(value(invalid, 'ao')).toEqual([null, null, null, null, null, 0.5])
    const periodOrder = AWESOME_OSCILLATOR.calculate(bars([1, 2, 3]), {
      fast: 3,
      slow: 2,
    })
    expect(value(periodOrder, 'ao')).toEqual([null, null, null])
    const overflow = AWESOME_OSCILLATOR.calculate(bars([1e308, 1e308]), {
      fast: 1,
      slow: 2,
    })
    expect(value(overflow, 'ao')).toEqual([null, null])
  })

  it('warms each TRIX EMA stage and signal after invalid input', () => {
    const result = TRIX.calculate(
      bars([1, 2, 3, 4, Number.NaN, 6, 7, 8, 9, 10, 11, 12]),
      { period: 2, signal: 2 },
    )
    const trix = value(result, 'trix')
    const signal = value(result, 'signal')
    expect(trix.slice(0, 4)).toEqual([null, null, null, null])
    expect(trix.slice(4, 9)).toEqual([null, null, null, null, null])
    expect(trix[9]).not.toBeNull()
    expect(signal[9]).toBeNull()
    expect(signal[10]).not.toBeNull()
  })

  it('returns gaps for a zero triple EMA reference and numeric overflow', () => {
    const zero = TRIX.calculate(bars([0, 0, 0, 0, 0]), {
      period: 1,
      signal: 1,
    })
    expect(value(zero, 'trix')).toEqual([null, null, null, null, null])
    const overflow = TRIX.calculate(bars([-1e308, -1e308, -1e308, 1e308]), {
      period: 1,
      signal: 1,
    })
    expect(value(overflow, 'trix')[3]).toBeNull()
    expect(value(overflow, 'signal')[3]).toBeNull()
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

  it('calculates Bollinger %B with population bands and flat-band neutrality', () => {
    const result = BOLLINGER_PERCENT_B.calculate(bars([1, 2, 3, 4]), {
      period: 3,
      deviation: 2,
    })
    const sigma = Math.sqrt(2 / 3)
    expect(value(result, 'percentB').slice(0, 2)).toEqual([null, null])
    expect(value(result, 'percentB')[2]).toBeCloseTo(
      (3 - (2 - 2 * sigma)) / (4 * sigma),
    )
    const flat = BOLLINGER_PERCENT_B.calculate(bars([10, 10, 10]), {
      period: 3,
      deviation: 2,
    })
    expect(value(flat, 'percentB')).toEqual([null, null, 0.5])
  })

  it('preserves Bollinger %B overshoots and resets invalid windows', () => {
    const above = BOLLINGER_PERCENT_B.calculate(bars([0, 0, 10]), {
      period: 2,
      deviation: 0.1,
    })
    expect(value(above, 'percentB')[2]).toBeGreaterThan(1)
    const below = BOLLINGER_PERCENT_B.calculate(bars([10, 10, 0]), {
      period: 2,
      deviation: 0.1,
    })
    expect(value(below, 'percentB')[2]).toBeLessThan(0)
    const invalid = BOLLINGER_PERCENT_B.calculate(
      bars([1, 2, Number.NaN, 4, 5, 6]),
      {
        period: 2,
      },
    )
    expect(value(invalid, 'percentB')).toEqual([
      null,
      0.75,
      null,
      null,
      0.75,
      0.75,
    ])
  })

  it('returns null for non-finite Bollinger %B variance arithmetic', () => {
    const result = BOLLINGER_PERCENT_B.calculate(bars([-1e308, 1e308]), {
      period: 2,
      deviation: 2,
    })
    expect(value(result, 'percentB')).toEqual([null, null])
  })

  it('calculates Bollinger Bandwidth as band width relative to the middle band', () => {
    const result = BOLLINGER_BANDWIDTH.calculate(bars([1, 2, 3, 4]), {
      period: 3,
      deviation: 2,
    })
    const sigma = Math.sqrt(2 / 3)
    expect(value(result, 'bandwidth').slice(0, 2)).toEqual([null, null])
    expect(value(result, 'bandwidth')[2]).toBeCloseTo(200 * sigma)
    const flat = BOLLINGER_BANDWIDTH.calculate(bars([10, 10, 10]), {
      period: 3,
      deviation: 2,
    })
    expect(value(flat, 'bandwidth')).toEqual([null, null, 0])
  })

  it('leaves Bollinger Bandwidth blank for zero middle bands and unsafe windows', () => {
    const zeroMiddle = BOLLINGER_BANDWIDTH.calculate(bars([-1, 0, 1]), {
      period: 3,
      deviation: 2,
    })
    expect(value(zeroMiddle, 'bandwidth')).toEqual([null, null, null])
    const invalid = BOLLINGER_BANDWIDTH.calculate(
      bars([1, 2, Number.NaN, 4, 5, 6]),
      { period: 2 },
    )
    expect(value(invalid, 'bandwidth')[2]).toBeNull()
    expect(value(invalid, 'bandwidth')[4]).not.toBeNull()
    const overflow = BOLLINGER_BANDWIDTH.calculate(bars([-1e308, 1e308]), {
      period: 2,
    })
    expect(value(overflow, 'bandwidth')).toEqual([null, null])
  })

  it('calculates Keltner EMA center and ATR-width bands', () => {
    const result = KELTNER_CHANNELS.calculate(bars([10, 12, 11]), {
      period: 2,
      atrPeriod: 1,
      multiplier: 2,
    })
    expect(value(result, 'middle')).toEqual([null, 11, 11])
    expect(value(result, 'upper')).toEqual([null, 17, 15])
    expect(value(result, 'lower')).toEqual([null, 5, 7])
  })

  it('calculates Donchian high, low and midpoint from the rolling window', () => {
    const source = [
      { ...bars([5])[0]!, high: 8, low: 3 },
      { ...bars([6])[0]!, high: 10, low: 2 },
      { ...bars([7])[0]!, high: 9, low: 4 },
      { ...bars([8])[0]!, high: 12, low: 5 },
    ]
    const result = DONCHIAN_CHANNELS.calculate(source, { period: 3 })
    expect(value(result, 'upper')).toEqual([null, null, 10, 12])
    expect(value(result, 'middle')).toEqual([null, null, 6, 7])
    expect(value(result, 'lower')).toEqual([null, null, 2, 2])
  })

  it('leaves Donchian windows blank across invalid highs and recovers', () => {
    const result = DONCHIAN_CHANNELS.calculate(
      [
        { ...bars([5])[0]!, high: 8, low: 3 },
        { ...bars([6])[0]!, high: 10, low: 2 },
        { ...bars([7])[0]!, high: Number.NaN, low: 4 },
        { ...bars([8])[0]!, high: 12, low: 5 },
        { ...bars([9])[0]!, high: 11, low: 6 },
      ],
      { period: 2 },
    )
    expect(value(result, 'upper')).toEqual([null, 10, null, null, 12])
    expect(value(result, 'middle')).toEqual([null, 6, null, null, 8.5])
    expect(value(result, 'lower')).toEqual([null, 2, null, null, 5])
  })

  it('calculates Ichimoku lines from configurable rolling midpoints', () => {
    const source = [
      { ...bars([5])[0]!, high: 10, low: 2 },
      { ...bars([8])[0]!, high: 12, low: 4 },
      { ...bars([9])[0]!, high: 14, low: 6 },
      { ...bars([11])[0]!, high: 18, low: 8 },
      { ...bars([13])[0]!, high: 20, low: 10 },
    ]
    const result = ICHIMOKU_CLOUD.calculate(source, {
      conversionLength: 2,
      baseLength: 3,
      spanBLength: 4,
      displacement: 2,
    })
    expect(value(result, 'tenkan')).toEqual([null, 7, 9, 12, 14])
    expect(value(result, 'kijun')).toEqual([null, null, 8, 11, 13])
    expect(value(result, 'spanA')).toEqual([null, null, 8.5, 11.5, 13.5])
    expect(value(result, 'spanB')).toEqual([null, null, null, 10, 12])
    expect(value(result, 'chikou')).toEqual([5, 8, 9, 11, 13])
  })

  it('leaves Ichimoku rolling windows blank across invalid OHLC and recovers', () => {
    const source = [
      { ...bars([5])[0]!, high: 10, low: 2 },
      { ...bars([8])[0]!, high: 12, low: 4 },
      { ...bars([9])[0]!, high: Number.NaN, low: 6 },
      { ...bars([11])[0]!, high: 18, low: 8 },
      { ...bars([13])[0]!, high: 20, low: 10 },
    ]
    const result = ICHIMOKU_CLOUD.calculate(source, {
      conversionLength: 2,
      baseLength: 3,
      spanBLength: 4,
      displacement: 2,
    })
    expect(value(result, 'tenkan')).toEqual([null, 7, null, null, 14])
    expect(value(result, 'kijun')).toEqual([null, null, null, null, null])
    expect(value(result, 'spanA')).toEqual([null, null, null, null, null])
    expect(value(result, 'spanB')).toEqual([null, null, null, null, null])
  })

  it('initializes Supertrend, trails its bands and reverses on close crosses', () => {
    const source = [
      { ...bars([11])[0]!, high: 12, low: 8, close: 11 },
      { ...bars([12])[0]!, high: 13, low: 9, close: 12 },
      { ...bars([5])[0]!, high: 10, low: 4, close: 5 },
      { ...bars([4])[0]!, high: 8, low: 2, close: 4 },
    ]
    const result = SUPERTREND.calculate(source, { period: 1, multiplier: 1 })
    expect(value(result, 'supertrend')).toEqual([6, 7, 14, 11])
  })

  it('reinitializes Supertrend after invalid bars and clamps multiplier inputs', () => {
    const source = [
      { ...bars([11])[0]!, high: 12, low: 8, close: 11 },
      { ...bars([Number.NaN])[0]!, high: 12, low: 8 },
      { ...bars([6])[0]!, high: 8, low: 4, close: 6 },
      { ...bars([6])[0]!, high: 8, low: 4, close: 6 },
    ]
    const result = SUPERTREND.calculate(source, { period: 1, multiplier: 0 })
    expect(value(result, 'supertrend')).toEqual([9.6, null, 5.6, 5.6])
  })

  it('calculates Williams %R from the rolling high-low range', () => {
    const source = [
      { ...bars([2])[0]!, high: 10, low: 0 },
      { ...bars([10])[0]!, high: 12, low: 2 },
      { ...bars([12])[0]!, high: 12, low: 0 },
      { ...bars([1])[0]!, high: 11, low: 1 },
      { ...bars([0])[0]!, high: 12, low: 0 },
    ]
    const result = WILLIAMS_R.calculate(source, { period: 3 })
    expect(value(result, 'williamsR')).toEqual([
      null,
      null,
      0,
      (-100 * 11) / 12,
      -100,
    ])
  })

  it('calculates Aroon Up/Down with period+1 bars and newest-extreme ties', () => {
    const source = [
      { ...bars([5])[0]!, high: 10, low: 5 },
      { ...bars([5])[0]!, high: 12, low: 4 },
      { ...bars([5])[0]!, high: 12, low: 3 },
      { ...bars([5])[0]!, high: 11, low: 2 },
    ]
    const result = AROON.calculate(source, { period: 2 })
    expect(value(result, 'up')).toEqual([null, null, 100, 50])
    expect(value(result, 'down')).toEqual([null, null, 100, 100])
  })

  it('keeps Aroon bounded and recovers when invalid bars leave the window', () => {
    const source = [
      { ...bars([5])[0]!, high: 8, low: 4 },
      { ...bars([5])[0]!, high: 9, low: 3 },
      { ...bars([5])[0]!, high: Number.NaN, low: 2 },
      { ...bars([5])[0]!, high: 7, low: 1 },
      { ...bars([5])[0]!, high: 8, low: 2 },
      { ...bars([5])[0]!, high: 9, low: 3 },
    ]
    const result = AROON.calculate(source, { period: 2 })
    expect(value(result, 'up')).toEqual([null, null, null, null, null, 100])
    expect(value(result, 'down')).toEqual([null, null, null, null, null, 0])
    for (const line of ['up', 'down'])
      for (const entry of value(result, line))
        if (entry !== null) {
          expect(entry).toBeGreaterThanOrEqual(0)
          expect(entry).toBeLessThanOrEqual(100)
        }
  })

  it('returns neutral Williams %R on flat ranges and recovers after invalid bars', () => {
    const flat = WILLIAMS_R.calculate(
      Array.from({ length: 3 }, () => ({
        time: 0,
        open: 5,
        high: 5,
        low: 5,
        close: 5,
        volume: 1,
      })),
      { period: 3 },
    )
    expect(value(flat, 'williamsR')).toEqual([null, null, -50])
    const gap = WILLIAMS_R.calculate(bars([10, 11, Number.NaN, 8, 9, 10]), {
      period: 2,
    })
    expect(value(gap, 'williamsR')).toEqual([
      null,
      -100 / 3,
      null,
      null,
      -100 / 3,
      -100 / 3,
    ])
  })

  it('emits all Keltner lines together and recovers after invalid source bars', () => {
    const result = KELTNER_CHANNELS.calculate(
      bars([10, 12, Number.NaN, 8, 9, 10]),
      { period: 2, atrPeriod: 2, multiplier: 2 },
    )
    expect(value(result, 'middle').slice(0, 4)).toEqual([null, 11, null, null])
    expect(value(result, 'upper').slice(0, 4)).toEqual([null, 16, null, null])
    expect(value(result, 'lower').slice(0, 4)).toEqual([null, 6, null, null])
    expect(value(result, 'middle').slice(4)).toEqual([8.5, 9.5])
    expect(value(result, 'upper').slice(4)).toEqual([12.5, 13.5])
    expect(value(result, 'lower').slice(4)).toEqual([4.5, 5.5])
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
