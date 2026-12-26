import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'

const run = promisify(execFile)

/**
 * Runs a snippet in a real Node process with the repository root as cwd, so
 * `trading-chart-pro` resolves through the package's own `exports` map
 * instead of Vite's resolver.
 */
const probe = (script: string) =>
  run('node', ['--input-type=module', '-e', script], {
    cwd: process.cwd(),
  }).then((result) => JSON.parse(result.stdout))

const esmScript = `
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import * as pkg from 'trading-chart-pro'
const markup = renderToString(pkg.Hello({ name: 'ESM' }))
const chart = renderToString(createElement(pkg.TradingChart))
const grid = renderToString(createElement(pkg.TradingChartGrid, null,
  createElement('span', null, 'Grid pane one'),
  createElement('span', null, 'Grid pane two')
))
const indicatorIds = pkg.BUILTIN_INDICATORS.map(({ id }) => id)
console.log(JSON.stringify({ keys: Object.keys(pkg).sort(), markup, chart, grid, indicatorIds }))
`

const cjsScript = `
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToString } = require('react-dom/server')
const pkg = require('trading-chart-pro')
const markup = renderToString(pkg.Hello({ name: 'CJS' }))
const chart = renderToString(React.createElement(pkg.TradingChart))
const grid = renderToString(React.createElement(pkg.TradingChartGrid, null,
  React.createElement('span', null, 'Grid pane one'),
  React.createElement('span', null, 'Grid pane two')
))
const indicatorIds = pkg.BUILTIN_INDICATORS.map(({ id }) => id)
console.log(JSON.stringify({ keys: Object.keys(pkg).sort(), markup, chart, grid, indicatorIds }))
`

describe('built package', () => {
  it('exposes Hello through the ES module entry', async () => {
    const result = await probe(esmScript)
    expect(result.keys).toEqual([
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
    expect(result.markup).toBe('<div class="tc-hello">Hello, ESM!</div>')
    expect(result.indicatorIds).toEqual([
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
  })

  it('exposes Hello through the CommonJS entry', async () => {
    const result = await probe(cjsScript)
    expect(result.keys).toEqual([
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
    expect(result.markup).toBe('<div class="tc-hello">Hello, CJS!</div>')
    expect(result.indicatorIds).toEqual([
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
  })

  it('keeps event mark types erased from both runtime entry points', async () => {
    for (const script of [esmScript, cjsScript]) {
      const result = await probe(script)
      expect(result.keys).not.toContain('MarkRequest')
      expect(result.keys).not.toContain('ChartMark')
      expect(result.keys).not.toContain('TimescaleMark')
    }
  })

  it('keeps layout storage types erased from both runtime entries', async () => {
    for (const script of [esmScript, cjsScript]) {
      const result = await probe(script)
      expect(result.keys).not.toContain('ChartLayoutSummary')
      expect(result.keys).not.toContain('ChartLayoutRecord')
      expect(result.keys).not.toContain('LayoutStorage')
      expect(result.keys).not.toContain('IndicatorTemplateEntry')
      expect(result.keys).not.toContain('IndicatorTemplateRecord')
      expect(result.keys).not.toContain('IndicatorTemplateStorage')
      expect(result.keys).not.toContain('IndicatorTemplateSummary')
    }
  })

  it('renders identical markup from both entries', async () => {
    const esm = await probe(esmScript.replace("'ESM'", "'SSR'"))
    const cjs = await probe(cjsScript.replace("'CJS'", "'SSR'"))
    expect(esm.markup).toBe('<div class="tc-hello">Hello, SSR!</div>')
    expect(esm.markup).toBe(cjs.markup)
  })

  it('server-renders the chart through both entries', async () => {
    const esm = await probe(esmScript)
    const cjs = await probe(cjsScript)
    expect(esm.chart).toContain('tc-chart')
    expect(esm.chart).toContain('<canvas')
    expect(esm.chart).toBe(cjs.chart)
  })

  it('server-renders a chart grid through both entries', async () => {
    const esm = await probe(esmScript)
    const cjs = await probe(cjsScript)
    expect(esm.grid).toContain('tc-chart-grid')
    expect(esm.grid).toContain('Grid pane one')
    expect(esm.grid).toContain('Grid pane two')
    expect(esm.grid).toBe(cjs.grid)
  })

  it('resolves the offline instrument through both entries', async () => {
    for (const script of [esmScript, cjsScript]) {
      const result = await probe(
        script.replace(
          'keys: Object.keys(pkg).sort()',
          `info: await pkg.createSyntheticDatafeed().resolveSymbol('DEMO')`,
        ),
      )
      expect(result.info.symbol).toBe('DEMO')
    }
  })

  it('keeps mark interfaces type-only in both runtime entries', async () => {
    for (const script of [esmScript, cjsScript]) {
      const result = await probe(script)
      expect(result.keys).not.toContain('MarkRequest')
      expect(result.keys).not.toContain('ChartMark')
      expect(result.keys).not.toContain('TimescaleMark')
    }
  })
})
