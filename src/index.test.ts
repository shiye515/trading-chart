import { describe, expect, expectTypeOf, it } from 'vitest'
import * as exports from './index.js'
import type {
  Bar,
  ChartGridWorkspaceRecord,
  ChartGridWorkspaceState,
  ChartGridWorkspaceStorage,
  ChartGridWorkspaceSummary,
  ChartMark,
  ChartLayoutRecord,
  ChartLayoutSummary,
  ChartStyle,
  Datafeed,
  DatafeedConfiguration,
  IndicatorConfig,
  IndicatorDefinition,
  IndicatorInput,
  IndicatorPlot,
  IndicatorPoint,
  IndicatorTemplateEntry,
  IndicatorTemplateRecord,
  IndicatorTemplateStorage,
  IndicatorTemplateSummary,
  Interval,
  MarkRequest,
  LayoutStorage,
  TimescaleMark,
  TimescaleMarkShape,
  TradingChartProps,
} from './index.js'

describe('package root exports', () => {
  it('exposes the public component API', () => {
    expect(Object.keys(exports).sort()).toEqual([
      'BUILTIN_INDICATORS',
      'DRAWING_TOOL_IDS',
      'Hello',
      'TradingChart',
      'TradingChartGrid',
      'createChartGridWorkspaceId',
      'createLocalStorageChartGridWorkspaceStorage',
      'createLocalStorageIndicatorTemplateStorage',
      'createSyntheticDatafeed',
      'resolveChartGridWorkspaceStorage',
    ])
    expect(exports.BUILTIN_INDICATORS.map(({ id }) => id)).toEqual([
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
    expectTypeOf(exports.createSyntheticDatafeed).returns.toEqualTypeOf<
      NonNullable<TradingChartProps['datafeed']>
    >()
  })
})

describe('public types', () => {
  it('names every interval a consumer can pass', () => {
    expectTypeOf<Interval>().toEqualTypeOf<
      | '1m'
      | '3m'
      | '5m'
      | '15m'
      | '30m'
      | '45m'
      | '1h'
      | '2h'
      | '3h'
      | '4h'
      | '1D'
      | '1W'
      | '1M'
      | '3M'
      | '6M'
      | '12M'
    >()
  })

  it('describes the props of the chart', () => {
    expectTypeOf<TradingChartProps>().toMatchTypeOf<{
      data?: readonly Bar[]
      className?: string
      theme?: 'light' | 'dark'
      chartStyle?: ChartStyle
      defaultChartStyle?: ChartStyle
      onChartStyleChange?: (style: ChartStyle) => void
      symbol?: string
      symbolDescription?: string
      exchange?: string
      defaultInterval?: Interval
      interval?: Interval
      onIntervalChange?: (interval: Interval) => void
      indicatorDefinitions?: readonly IndicatorDefinition[]
      indicators?: readonly IndicatorConfig[]
      defaultIndicators?: readonly IndicatorConfig[]
      onIndicatorsChange?: (indicators: readonly IndicatorConfig[]) => void
    }>()
  })

  it('exports chart-grid workspace storage contracts', () => {
    expectTypeOf<ChartGridWorkspaceRecord['content']>().toEqualTypeOf<string>()
    expectTypeOf<
      ChartGridWorkspaceSummary['updatedAt']
    >().toEqualTypeOf<number>()
    expectTypeOf<ChartGridWorkspaceState['layout']>().toEqualTypeOf<
      'single' | 'twoColumns' | 'twoRows' | 'four'
    >()
    expectTypeOf<ChartGridWorkspaceStorage['save']>().toBeFunction()
  })

  it('exports the public indicator definition and output types', () => {
    expectTypeOf<IndicatorInput['default']>().toEqualTypeOf<number>()
    expectTypeOf<IndicatorPlot['type']>().toEqualTypeOf<'line' | 'histogram'>()
    expectTypeOf<IndicatorPoint['values']>().toEqualTypeOf<
      Record<string, number | null>
    >()
    expectTypeOf<IndicatorDefinition['calculate']>().toBeFunction()
  })

  it('exports opt-in marker datafeed types', () => {
    const request: MarkRequest = {
      from: 0,
      to: 60_000,
      interval: '1m',
    }
    const chartMark: ChartMark = {
      id: 'earnings-1',
      time: request.from,
      label: 'E',
      color: '#f0a000',
      text: ['Quarterly earnings'],
    }
    const timescaleMark: TimescaleMark = {
      id: 'dividend-1',
      time: request.from,
      label: 'D',
      color: '#2962ff',
      shape: 'diamond',
      tooltip: ['Cash dividend'],
    }
    const configuration: DatafeedConfiguration = {
      baseInterval: '1m',
      supportsMarks: true,
      supportsTimescaleMarks: true,
    }
    expectTypeOf<NonNullable<Datafeed['getMarks']>>().toBeFunction()
    expectTypeOf<NonNullable<Datafeed['getTimescaleMarks']>>().toBeFunction()
    expectTypeOf<MarkRequest['interval']>().toEqualTypeOf<Interval>()
    expectTypeOf<TimescaleMarkShape>().toEqualTypeOf<
      'circle' | 'square' | 'diamond' | 'triangle'
    >()
    expect(configuration.supportsMarks).toBe(true)
    expect(chartMark.text).toEqual(['Quarterly earnings'])
    expect(timescaleMark.tooltip).toEqual(['Cash dividend'])
  })

  it('exports the optional chart layout storage contract', () => {
    const summary: ChartLayoutSummary = {
      id: 'layout-1',
      name: 'Main view',
      updatedAt: 1,
    }
    const record: ChartLayoutRecord = {
      ...summary,
      content: '{"schemaVersion":1}',
    }
    const storage: LayoutStorage = {
      async list() {
        return [summary]
      },
      async get(id) {
        return id === record.id ? record : null
      },
      async save() {},
      async delete() {},
    }
    expectTypeOf<TradingChartProps['layoutStorage']>().toEqualTypeOf<
      LayoutStorage | null | undefined
    >()
    expectTypeOf<ChartLayoutRecord['content']>().toEqualTypeOf<string>()
    expectTypeOf<LayoutStorage['get']>().toBeFunction()
    expect(storage.list).toBeTypeOf('function')
  })

  it('exports the optional indicator template storage contract', () => {
    expectTypeOf<IndicatorTemplateEntry>().toEqualTypeOf<{
      definitionId: string
      inputs: Readonly<Record<string, number>>
    }>()
    expectTypeOf<IndicatorTemplateSummary>().toEqualTypeOf<{
      id: string
      name: string
      updatedAt: number
      indicatorCount: number
    }>()
    expectTypeOf<IndicatorTemplateRecord['indicators']>().toEqualTypeOf<
      readonly IndicatorTemplateEntry[]
    >()
    expectTypeOf<
      NonNullable<TradingChartProps['indicatorTemplateStorage']>
    >().toEqualTypeOf<IndicatorTemplateStorage>()
    expect(exports.createLocalStorageIndicatorTemplateStorage).toBeTypeOf(
      'function',
    )
  })
})
