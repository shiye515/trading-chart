import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'

const run = promisify(execFile)

const consumer = (moduleKind: 'ES module' | 'CommonJS') => `
import type {
  BarClickEvent,
  PriceAlertEvent,
  ChartStyle,
  CrosshairMoveEvent,
  Datafeed,
  DatafeedStreamStatus,
  ChartLayoutRecord,
  ChartLayoutSummary,
  ChartGridWorkspaceRecord,
  ChartGridWorkspaceState,
  ChartGridWorkspaceStorage,
  ChartGridWorkspaceSummary,
  IndicatorCalculationContext,
  IndicatorTemplateEntry,
  IndicatorTemplateRecord,
  IndicatorTemplateStorage,
  IndicatorTemplateSummary,
  LayoutStorage,
  SymbolInfo,
  TimeRange,
  TradingChartGridLayout,
  TradingChartGridProps,
  TradingChartProps,
} from '@shiye515/trading-chart'

const summary: ChartLayoutSummary = {
  id: 'layout-1',
  name: 'Main view',
  updatedAt: 1,
}
const record: ChartLayoutRecord = { ...summary, content: '{"schemaVersion":1}' }
const storage: LayoutStorage = {
  list: async () => [summary],
  get: async (id) => id === record.id ? record : null,
  save: async () => {},
  delete: async () => {},
}
const templateEntry: IndicatorTemplateEntry = {
  definitionId: 'sma',
  inputs: { length: 20 },
}
const templateSummary: IndicatorTemplateSummary = {
  id: 'template-1',
  name: 'Momentum',
  updatedAt: 1,
  indicatorCount: 1,
}
const template: IndicatorTemplateRecord = {
  id: templateSummary.id,
  name: templateSummary.name,
  updatedAt: templateSummary.updatedAt,
  indicators: [templateEntry],
}
const templateStorage: IndicatorTemplateStorage = {
  list: async () => [templateSummary],
  get: async (id) => id === template.id ? template : null,
  save: async () => {},
  delete: async () => {},
}
const chartProps: TradingChartProps = {
  watermark: 'Sample chart',
  pricePrecision: 3,
  defaultVisibleBars: 900,
  pointAndFigureBoxSizePercent: 1.5,
  pointAndFigureReversalBoxes: 3,
  kagiReversalPercent: 2.5,
  rangeBarSizePercent: 1.25,
  crosshairColor: '#ff00aa',
  crosshairLineStyle: 'dotted',
  layoutStorage: storage,
  indicatorTemplateStorage: templateStorage,
  chartStyle: 'pointAndFigure',
  visibleTimeRange: { from: 1, to: 2 },
  onVisibleTimeRangeChange: (range) => {
    const from: number = range.from
    const to: number = range.to
    void [from, to]
  },
  onSymbolChange: (symbol) => {
    const symbolId: string = symbol
    void symbolId
  },
  onCrosshairMove: (event) => {
    if (event) {
      const time: number = event.time
      const barClose: number = event.bar.close
      const price: number | null = event.price
      void [time, barClose, price]
    }
  },
  onBarClick: (event) => {
    const time: number = event.time
    const barClose: number = event.bar.close
    const price: number | null = event.price
    void [time, barClose, price]
  },
  onPriceAlert: (event) => {
    const alertId: string = event.alertId
    const symbol: string = event.symbol
    const threshold: number = event.price
    const direction: 'up' | 'down' | 'either' = event.direction
    const time: number = event.time
    const close: number = event.bar.close
    void [alertId, symbol, threshold, direction, time, close]
  },
}
const streamStatus: DatafeedStreamStatus = 'disconnected'
const streamStatusCallback: NonNullable<
  Parameters<Datafeed['subscribeBars']>[3]
> = (status) => {
  const currentStatus: DatafeedStreamStatus = status
  void currentStatus
}
void [streamStatus, streamStatusCallback]
const priceAlertEvent: PriceAlertEvent = {
  alertId: 'alert-1',
  symbol: 'DEMO',
  price: 101,
  direction: 'up',
  time: 1,
  bar: { time: 1, open: 100, high: 102, low: 99, close: 101, volume: 10 },
}
void priceAlertEvent
const barClickEvent: BarClickEvent = {
  time: 1,
  bar: { time: 1, open: 1, high: 2, low: 0, close: 1.5, volume: 3 },
  price: null,
}
void barClickEvent
const crosshairEvent: CrosshairMoveEvent = {
  time: 1,
  bar: { time: 1, open: 1, high: 2, low: 0, close: 1.5, volume: 3 },
  price: null,
}
void crosshairEvent
const timeRange: TimeRange = { from: 1, to: 2 }
void timeRange
const calculationContext: IndicatorCalculationContext = {
  timeZone: 'America/New_York',
}
void calculationContext
const symbolInfo: SymbolInfo = {
  symbol: 'ACME',
  description: 'Acme stock',
  exchange: 'TEST',
  type: 'stock',
  timezone: 'America/New_York',
  session: '0930-1600:23456',
  extendedSession: '0400-2000:23456',
  priceScale: 100,
  minMove: 1,
}
void symbolInfo
const lineBreakStyle: ChartStyle = 'lineBreak'
const kagiStyle: ChartStyle = 'kagi'
const pointAndFigureStyle: ChartStyle = 'pointAndFigure'
const renkoStyle: ChartStyle = 'renko'
const rangeStyle: ChartStyle = 'range'
void [lineBreakStyle, kagiStyle, pointAndFigureStyle, rangeStyle, renkoStyle]
const disabledProps: TradingChartProps = {
  layoutStorage: null,
  indicatorTemplateStorage: null,
}
const gridLayout: TradingChartGridLayout = 'four'
const gridProps: TradingChartGridProps = {
  children: null,
  defaultLayout: gridLayout,
  gridLayoutStorage: null,
  syncCrosshair: true,
  syncInterval: true,
  syncPriceScale: true,
  syncSymbol: true,
  syncTimeScale: true,
}
const workspaceSummary: ChartGridWorkspaceSummary = {
  id: 'grid-1',
  name: 'Four charts',
  updatedAt: 1,
}
const workspaceRecord: ChartGridWorkspaceRecord = {
  ...workspaceSummary,
  content: '{"schemaVersion":1}',
}
const workspaceState: ChartGridWorkspaceState = {
  schemaVersion: 1,
  layout: gridLayout,
  columnSplit: 0.5,
  rowSplit: 0.5,
  panels: ['chart-1'],
}
const workspaceStorage: ChartGridWorkspaceStorage = {
  list: async () => [workspaceSummary],
  get: async (id) => id === workspaceRecord.id ? workspaceRecord : null,
  save: async () => {},
  delete: async () => {},
}
void [chartProps, disabledProps, gridLayout, gridProps, workspaceState, workspaceStorage, '${moduleKind}']
`

describe('layout storage declarations in the packed package', () => {
  it('resolves layout storage types through ESM and CommonJS declarations', async () => {
    const root = process.cwd()
    const temporary = await mkdtemp(join(root, '.chart-layout-types-'))
    try {
      const esm = join(temporary, 'consumer.mts')
      const cjs = join(temporary, 'consumer.cts')
      await Promise.all([
        writeFile(esm, consumer('ES module')),
        writeFile(cjs, consumer('CommonJS')),
      ])
      await run(
        resolve(root, 'node_modules/.bin/tsc'),
        [
          '--noEmit',
          '--ignoreConfig',
          '--strict',
          '--skipLibCheck',
          '--module',
          'Node16',
          '--moduleResolution',
          'Node16',
          '--target',
          'ES2022',
          '--types',
          'node',
          esm,
          cjs,
        ],
        { cwd: root },
      )
      expect(esm).toContain('.mts')
      expect(cjs).toContain('.cts')
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const output =
        typeof error === 'object' && error !== null
          ? ['stdout', 'stderr']
              .filter((key) => key in error)
              .map((key) => String(error[key as keyof typeof error]))
              .join('\n')
          : ''
      throw new Error(`${message}\n${output}`)
    } finally {
      await rm(temporary, { recursive: true, force: true })
    }
  })
})
