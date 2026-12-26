import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  type RenderResult,
} from '@testing-library/react'
import { StrictMode, useState, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  stubCanvasContexts,
  type Fake2DContext,
  type FakeDrawCall,
} from '../../test/fake2d.js'
import { intervalLabel, type Interval } from './intervals.js'
import type { Bar } from './model.js'
import { STYLE_ELEMENT_ID } from './styles.js'
import { LONG_PRESS_DELAY_MS } from './touchGestures.js'
import { TradingChart, type BarClickEvent } from './TradingChart.js'
import { TradingChartGrid } from './TradingChartGrid.js'
import { layoutTextAnnotation } from './drawings/textAnnotation.js'
import { darkTheme, lightTheme } from './theme.js'
import { DRAWING_TOOL_IDS } from './toolbarOptions.js'
import { createSyntheticDatafeed } from './syntheticDatafeed.js'
import {
  parseLayoutState,
  serializeLayoutState,
  type LayoutStateInput,
} from './layoutState.js'
import { quadraticCurvePointsFor } from './drawings/curve.js'
import type { ChartLayoutRecord, LayoutStorage } from './layouts.js'
import type {
  IndicatorTemplateRecord,
  IndicatorTemplateStorage,
} from './indicatorTemplates.js'
import type {
  ChartMark,
  Datafeed,
  DatafeedStreamStatus,
  MarkRequest,
  SymbolSearchResult,
  SymbolInfo,
  TimescaleMark,
} from './datafeed.js'
import type {
  IndicatorConfig,
  IndicatorDefinition,
} from './indicators/types.js'

/** Plot size of a chart whose container is 800×600. */
const PLOT_WIDTH = 744
const PLOT_HEIGHT = 519
/** Drawing area inside the canvas: the price axis takes the right strip. */
const AXIS_WIDTH = 68

const HOUR = 3_600_000
const END = Date.UTC(2026, 11, 11, 20)

/** A series of `count` hourly bars that ends at a fixed time. */
const series = (count: number): Bar[] =>
  Array.from({ length: count }, (_, i) => ({
    time: END - (count - 1 - i) * HOUR,
    open: 100,
    high: 101,
    low: 99,
    close: 100,
    volume: 1,
  }))

const measurementSeries: Bar[] = Array.from({ length: 6 }, (_, index) => {
  const close = 100 + index * 5
  return {
    time: END - (5 - index) * HOUR,
    open: close - 1,
    high: close + 2,
    low: close - 2,
    close,
    volume: 100 + index,
  }
})

const savedLayout = (
  id: string,
  name: string,
  overrides: Partial<LayoutStateInput> = {},
): ChartLayoutRecord => {
  const state: LayoutStateInput = {
    symbol: 'ALT',
    interval: '5m',
    chartStyle: 'line',
    theme: 'dark',
    priceScale: {
      mode: 'percent',
      side: 'left',
      inverted: true,
      manualRange: null,
    },
    displayTimeZone: 'UTC',
    sessionMode: 'extended',
    showOHLC: false,
    showChange: true,
    showVolume: true,
    showVolumeOverlay: true,
    showHorizontalGrid: true,
    showVerticalGrid: true,
    showLastPriceLine: true,
    indicators: [],
    drawings: [],
    ...overrides,
  }
  return {
    id,
    name,
    updatedAt: Date.now(),
    content: serializeLayoutState(state),
  }
}

const createLayoutStorage = (records: ChartLayoutRecord[]): LayoutStorage => ({
  async list() {
    return records.map(({ id, name, updatedAt }) => ({ id, name, updatedAt }))
  },
  async get(id) {
    return records.find((record) => record.id === id) ?? null
  },
  async save(record) {
    const index = records.findIndex(({ id }) => id === record.id)
    if (index === -1) records.push(record)
    else records[index] = record
  },
  async delete(id) {
    const index = records.findIndex((record) => record.id === id)
    if (index !== -1) records.splice(index, 1)
  },
})

const createIndicatorTemplateStorage = (
  records: IndicatorTemplateRecord[],
): IndicatorTemplateStorage => ({
  async list() {
    return records.map(({ id, name, updatedAt, indicators }) => ({
      id,
      name,
      updatedAt,
      indicatorCount: indicators.length,
    }))
  },
  async get(id) {
    return records.find((record) => record.id === id) ?? null
  },
  async save(record) {
    const index = records.findIndex(({ id }) => id === record.id)
    if (index === -1) records.push(record)
    else records[index] = record
  },
  async delete(id) {
    const index = records.findIndex((record) => record.id === id)
    if (index !== -1) records.splice(index, 1)
  },
})

const layoutSymbolInfo = (symbol: string): SymbolInfo => ({
  symbol,
  description: `${symbol} instrument`,
  exchange: 'TEST',
  type: 'stock',
  timezone: 'UTC',
  session: '24x7',
  priceScale: 100,
  minMove: 1,
})

function createLayoutDatafeed(resolveSymbol: Datafeed['resolveSymbol']) {
  const minute = 60_000
  const base = Math.floor(Date.now() / minute) * minute - 20 * minute
  const bars = Array.from({ length: 20 }, (_, index) => ({
    time: base + index * minute,
    open: 100 + index,
    high: 101 + index,
    low: 99 + index,
    close: 100 + index,
    volume: 10,
  }))
  const onReady = vi
    .fn<Datafeed['onReady']>()
    .mockResolvedValue({ baseInterval: '1m' })
  const resolveSymbolMock = vi.fn(resolveSymbol)
  const getBars = vi
    .fn<Datafeed['getBars']>()
    .mockResolvedValue({ bars, noData: true })
  const subscribeBars = vi.fn<Datafeed['subscribeBars']>()
  const unsubscribeBars = vi.fn<Datafeed['unsubscribeBars']>()
  const feed: Datafeed = {
    onReady,
    searchSymbols: async () => [],
    resolveSymbol: resolveSymbolMock,
    getBars,
    subscribeBars,
    unsubscribeBars,
  }
  return { feed, onReady, resolveSymbol: resolveSymbolMock, getBars }
}

function createComparisonDatafeed() {
  const minute = 60_000
  const base = Math.floor(Date.now() / minute) * minute - 3 * minute
  const infos: Record<string, SymbolInfo> = {
    DEMO: { ...layoutSymbolInfo('DEMO'), description: 'Demo' },
    MAIN: { ...layoutSymbolInfo('MAIN'), description: 'Main Index' },
    COMP: { ...layoutSymbolInfo('COMP'), description: 'Comparison Co' },
    ALT: { ...layoutSymbolInfo('ALT'), description: 'Alternative Co' },
  }
  const results: SymbolSearchResult[] = Object.values(infos).filter(
    (info) => info.symbol !== 'DEMO',
  )
  const onReady = vi.fn<Datafeed['onReady']>().mockResolvedValue({
    baseInterval: '1m',
  })
  const searchSymbols = vi.fn<Datafeed['searchSymbols']>(async (query) =>
    results.filter((result) =>
      `${result.symbol} ${result.description}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    ),
  )
  const resolveSymbol = vi.fn<Datafeed['resolveSymbol']>(async (symbol) => {
    const result = infos[symbol]
    if (!result) throw new Error(`Unknown symbol ${symbol}`)
    return result
  })
  const getBars = vi.fn<Datafeed['getBars']>(async (info) => {
    const start =
      info.symbol === 'COMP' ? 50 : info.symbol === 'ALT' ? 200 : 100
    return {
      bars: Array.from({ length: 3 }, (_, index) => {
        const close = start * (1 + index * 0.1)
        return {
          time: base + index * minute,
          open: close,
          high: close + 1,
          low: close - 1,
          close,
          volume: 10,
        }
      }),
      noData: true,
    }
  })
  const subscribeBars = vi.fn<Datafeed['subscribeBars']>()
  const unsubscribeBars = vi.fn<Datafeed['unsubscribeBars']>()
  const feed: Datafeed = {
    onReady,
    searchSymbols,
    resolveSymbol,
    getBars,
    subscribeBars,
    unsubscribeBars,
  }
  return {
    feed,
    infos,
    searchSymbols,
    resolveSymbol,
    getBars,
    subscribeBars,
    unsubscribeBars,
  }
}

function mockSnapshotBrowser(clipboardWrite: Clipboard['write']) {
  const blob = new Blob(['snapshot png'], { type: 'image/png' })
  const originalToBlob = Object.getOwnPropertyDescriptor(
    HTMLCanvasElement.prototype,
    'toBlob',
  )
  const originalClipboard = Object.getOwnPropertyDescriptor(
    navigator,
    'clipboard',
  )
  const originalClipboardItem = Object.getOwnPropertyDescriptor(
    globalThis,
    'ClipboardItem',
  )
  class FakeClipboardItem {
    constructor(readonly data: Record<string, Blob>) {}
  }
  Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
    configurable: true,
    value: (callback: BlobCallback) => callback(blob),
  })
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { write: clipboardWrite },
  })
  Object.defineProperty(globalThis, 'ClipboardItem', {
    configurable: true,
    value: FakeClipboardItem,
  })
  return {
    blob,
    FakeClipboardItem,
    restore() {
      if (originalToBlob)
        Object.defineProperty(
          HTMLCanvasElement.prototype,
          'toBlob',
          originalToBlob,
        )
      else Reflect.deleteProperty(HTMLCanvasElement.prototype, 'toBlob')
      if (originalClipboard)
        Object.defineProperty(navigator, 'clipboard', originalClipboard)
      else Reflect.deleteProperty(navigator, 'clipboard')
      if (originalClipboardItem)
        Object.defineProperty(
          globalThis,
          'ClipboardItem',
          originalClipboardItem,
        )
      else Reflect.deleteProperty(globalThis, 'ClipboardItem')
    },
  }
}

function mockCsvBrowser(fail = false) {
  const blobs: Blob[] = []
  const filenames: string[] = []
  const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
    URL,
    'createObjectURL',
  )
  const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
    URL,
    'revokeObjectURL',
  )
  const createObjectURL = vi.fn((blob: Blob) => {
    if (fail) throw new Error('blocked')
    blobs.push(blob)
    return 'blob:chart-data'
  })
  const revokeObjectURL = vi.fn()
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: createObjectURL,
  })
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: revokeObjectURL,
  })
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(function (this: HTMLAnchorElement) {
      filenames.push(this.download)
    })
  return {
    blobs,
    filenames,
    revokeObjectURL,
    restore() {
      click.mockRestore()
      if (originalCreateObjectURL)
        Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL)
      else Reflect.deleteProperty(URL, 'createObjectURL')
      if (originalRevokeObjectURL)
        Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectURL)
      else Reflect.deleteProperty(URL, 'revokeObjectURL')
    },
  }
}

const data: Bar[] = [
  {
    time: Date.UTC(2026, 0, 2, 10),
    open: 100,
    high: 112,
    low: 98,
    close: 110,
    volume: 300,
  },
  {
    time: Date.UTC(2026, 0, 2, 11),
    open: 110,
    high: 113,
    low: 104,
    close: 105,
    volume: 500,
  },
  {
    time: Date.UTC(2026, 0, 2, 12),
    open: 105,
    high: 109,
    low: 103,
    close: 108,
    volume: 200,
  },
]

const intervalSyncFeed = createSyntheticDatafeed()

function IntervalStatefulChart({ symbol }: { symbol: string }) {
  const [interval, setInterval] = useState<Interval>('5m')
  return (
    <div>
      <TradingChart
        datafeed={intervalSyncFeed}
        symbol={symbol}
        interval={interval}
        onIntervalChange={setInterval}
      />
      <output data-testid={`interval-${symbol}`}>{interval}</output>
    </div>
  )
}

let contexts: Map<HTMLCanvasElement, Fake2DContext>
beforeAll(() => {
  contexts = stubCanvasContexts()
})
afterEach(() => {
  cleanup()
  removeFullscreen()
  vi.useRealTimers()
})

type ChartView = RenderResult & {
  main: HTMLCanvasElement
  overlay: HTMLCanvasElement
}

/**
 * Renders a chart, lays its plot area out (jsdom has no layout engine) and
 * waits for the first frame.
 */
async function mountChart(element: ReactElement): Promise<ChartView> {
  const view = render(element)
  const plot = view.container.querySelector<HTMLElement>('.tc-chart__plot')
  const main = view.container.querySelector<HTMLCanvasElement>(
    'canvas.tc-chart__canvas',
  )
  const overlay = view.container.querySelector<HTMLCanvasElement>(
    'canvas.tc-chart__overlay',
  )
  if (!plot || !main || !overlay)
    throw new Error('the chart shell is incomplete')
  Object.defineProperty(plot, 'clientWidth', {
    value: PLOT_WIDTH,
    configurable: true,
  })
  Object.defineProperty(plot, 'clientHeight', {
    value: PLOT_HEIGHT,
    configurable: true,
  })
  window.dispatchEvent(new Event('resize'))
  await waitFor(() =>
    expect(main.width).toBe(Math.round(PLOT_WIDTH * window.devicePixelRatio)),
  )
  return { ...view, main, overlay }
}

type GridChartView = RenderResult & {
  mains: HTMLCanvasElement[]
  overlays: HTMLCanvasElement[]
}

async function mountGridPair(
  syncTimeScale: boolean,
  sourceBars: readonly Bar[] = series(100),
  receiverBars: readonly Bar[] = sourceBars,
  syncPriceScale = false,
  sourceSymbol = 'DEMO',
  receiverSymbol = 'ACME',
): Promise<GridChartView> {
  const view = render(
    <TradingChartGrid
      defaultLayout="twoColumns"
      syncTimeScale={syncTimeScale}
      syncPriceScale={syncPriceScale}
    >
      <TradingChart data={sourceBars} symbol={sourceSymbol} />
      <TradingChart data={receiverBars} symbol={receiverSymbol} />
    </TradingChartGrid>,
  )
  const plots = [
    ...view.container.querySelectorAll<HTMLElement>('.tc-chart__plot'),
  ]
  const mains = [
    ...view.container.querySelectorAll<HTMLCanvasElement>(
      'canvas.tc-chart__canvas',
    ),
  ]
  const overlays = [
    ...view.container.querySelectorAll<HTMLCanvasElement>(
      'canvas.tc-chart__overlay',
    ),
  ]
  if (plots.length !== 2 || mains.length !== 2 || overlays.length !== 2)
    throw new Error('the two-chart grid is incomplete')
  for (const plot of plots) {
    Object.defineProperty(plot, 'clientWidth', {
      value: PLOT_WIDTH,
      configurable: true,
    })
    Object.defineProperty(plot, 'clientHeight', {
      value: PLOT_HEIGHT,
      configurable: true,
    })
  }
  window.dispatchEvent(new Event('resize'))
  await waitFor(() =>
    expect(mains.every((canvas) => canvas.width === PLOT_WIDTH)).toBe(true),
  )
  return { ...view, mains, overlays }
}

async function mountPriceScaleGrid(
  syncPriceScale: boolean,
): Promise<GridChartView> {
  const bars = series(100)
  const view = render(
    <TradingChartGrid defaultLayout="four" syncPriceScale={syncPriceScale}>
      <TradingChart data={bars} symbol="DEMO" />
      <TradingChart data={bars} symbol="DEMO" />
      <TradingChart data={bars} symbol="ACME" />
      <TradingChart data={bars} symbol="ALT" />
    </TradingChartGrid>,
  )
  const plots = [
    ...view.container.querySelectorAll<HTMLElement>('.tc-chart__plot'),
  ]
  const mains = [
    ...view.container.querySelectorAll<HTMLCanvasElement>(
      'canvas.tc-chart__canvas',
    ),
  ]
  const overlays = [
    ...view.container.querySelectorAll<HTMLCanvasElement>(
      'canvas.tc-chart__overlay',
    ),
  ]
  if (plots.length !== 4 || mains.length !== 4 || overlays.length !== 4)
    throw new Error('the four-chart price-scale grid is incomplete')
  for (const plot of plots) {
    Object.defineProperty(plot, 'clientWidth', {
      value: PLOT_WIDTH,
      configurable: true,
    })
    Object.defineProperty(plot, 'clientHeight', {
      value: PLOT_HEIGHT,
      configurable: true,
    })
  }
  window.dispatchEvent(new Event('resize'))
  await waitFor(() =>
    expect(mains.every((canvas) => canvas.width === PLOT_WIDTH)).toBe(true),
  )
  return { ...view, mains, overlays }
}

async function placeTextAnnotation(
  overlay: HTMLCanvasElement,
  text: string,
  point: readonly [number, number] = [180, 160],
): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
  fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Text' }))
  fireEvent.pointerDown(overlay, {
    button: 0,
    clientX: point[0],
    clientY: point[1],
  })
  fireEvent.pointerUp(overlay, {
    button: 0,
    clientX: point[0],
    clientY: point[1],
  })
  const dialog = await screen.findByRole('dialog', { name: 'Text annotation' })
  fireEvent.change(
    within(dialog).getByRole('textbox', { name: 'Text annotation' }),
    { target: { value: text } },
  )
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save text' }))
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: 'Text annotation' }),
    ).toBeNull(),
  )
}

type IconMarkerLabel = 'Star' | 'Flag' | 'Circle' | 'Arrow'

async function chooseIconMarker(label: IconMarkerLabel): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name: 'Icons' }))
  const menu = await screen.findByRole('menu', { name: 'Icon markers' })
  fireEvent.click(within(menu).getByRole('menuitemradio', { name: label }))
}

function clickPlotPoint(
  overlay: HTMLCanvasElement,
  point: readonly [number, number],
): void {
  fireEvent.pointerDown(overlay, {
    button: 0,
    clientX: point[0],
    clientY: point[1],
  })
  fireEvent.pointerUp(overlay, {
    button: 0,
    clientX: point[0],
    clientY: point[1],
  })
}

async function placeIconMarker(
  overlay: HTMLCanvasElement,
  label: IconMarkerLabel,
  point: readonly [number, number],
): Promise<void> {
  await chooseIconMarker(label)
  clickPlotPoint(overlay, point)
}

async function choosePriceRange(): Promise<void> {
  fireEvent.click(
    screen.getByRole('button', { name: 'Prediction and measurement tools' }),
  )
  const menu = await screen.findByRole('menu', {
    name: 'Prediction and measurement tools',
  })
  fireEvent.click(
    within(menu).getByRole('menuitemradio', { name: 'Price range' }),
  )
}

async function choosePositionTool(label: 'Long position' | 'Short position') {
  fireEvent.click(
    screen.getByRole('button', { name: 'Prediction and measurement tools' }),
  )
  const menu = await screen.findByRole('menu', {
    name: 'Prediction and measurement tools',
  })
  fireEvent.click(within(menu).getByRole('menuitemradio', { name: label }))
}

async function chooseLineTool(
  label:
    | 'Trend line'
    | 'Horizontal line'
    | 'Horizontal Ray'
    | 'Vertical line'
    | 'Cross line'
    | 'Extended line'
    | 'Ray',
) {
  fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
  const menu = await screen.findByRole('menu', { name: 'Line drawing tools' })
  fireEvent.click(within(menu).getByRole('menuitemradio', { name: label }))
}

async function chooseEllipseTool() {
  fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
  const menu = await screen.findByRole('menu', { name: 'Shape drawing tools' })
  fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'Ellipse' }))
}

async function chooseParallelChannelTool() {
  fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
  const menu = await screen.findByRole('menu', { name: 'Shape drawing tools' })
  fireEvent.click(
    within(menu).getByRole('menuitemradio', { name: 'Parallel Channel' }),
  )
}

async function chooseDatePriceRangeTool() {
  fireEvent.click(
    screen.getByRole('button', { name: 'Prediction and measurement tools' }),
  )
  const menu = await screen.findByRole('menu', {
    name: 'Prediction and measurement tools',
  })
  fireEvent.click(
    within(menu).getByRole('menuitemradio', { name: 'Date and Price Range' }),
  )
}

async function chooseAnchoredVwapTool() {
  fireEvent.click(
    screen.getByRole('button', { name: 'Prediction and measurement tools' }),
  )
  const menu = await screen.findByRole('menu', {
    name: 'Prediction and measurement tools',
  })
  fireEvent.click(
    within(menu).getByRole('menuitemradio', { name: 'Anchored VWAP' }),
  )
}

async function chooseFibonacciExtensionTool() {
  fireEvent.click(
    screen.getByRole('button', { name: 'Trend-Based Fib Extension' }),
  )
}

function dragPlot(
  overlay: HTMLCanvasElement,
  start: readonly [number, number],
  end: readonly [number, number],
): void {
  fireEvent.pointerDown(overlay, {
    button: 0,
    clientX: start[0],
    clientY: start[1],
  })
  fireEvent.pointerMove(overlay, { clientX: end[0], clientY: end[1] })
  fireEvent.pointerUp(overlay, {
    button: 0,
    clientX: end[0],
    clientY: end[1],
  })
}

function clickPlot(overlay: HTMLCanvasElement, x: number, y: number): void {
  const pointerId = 1
  fireEvent.pointerDown(overlay, {
    button: 0,
    pointerId,
    pointerType: 'mouse',
    clientX: x,
    clientY: y,
  })
  fireEvent.pointerUp(overlay, {
    button: 0,
    pointerId,
    pointerType: 'mouse',
    clientX: x,
    clientY: y,
  })
  fireEvent.click(overlay, { button: 0, clientX: x, clientY: y })
}

/**
 * Draw calls of the newest frame painted on a canvas of the given width.
 */
function lastFrame(
  ctx: Fake2DContext | undefined,
  width = PLOT_WIDTH,
): FakeDrawCall[] {
  const calls = ctx?.calls ?? []
  let start = -1
  calls.forEach((call, index) => {
    if (
      call.op === 'fillRect' &&
      call.args[0] === 0 &&
      call.args[1] === 0 &&
      call.args[2] === width
    ) {
      start = index
    }
  })
  return start === -1 ? [] : calls.slice(start)
}

function lastOverlayTexts(ctx: Fake2DContext | undefined): string[] {
  const calls = ctx?.calls ?? []
  let start = -1
  calls.forEach((call, index) => {
    if (call.op === 'clearRect') start = index
  })
  return calls
    .slice(start === -1 ? 0 : start)
    .filter((call) => call.op === 'fillText')
    .map((call) => String(call.args[0]))
}

function lastTimeAxisLabels(ctx: Fake2DContext | undefined): string[] {
  return lastFrame(ctx)
    .filter(
      (call) => call.op === 'fillText' && call.args[2] === PLOT_HEIGHT - 21,
    )
    .map((call) => String(call.args[0]))
}

/**
 * X positions of the candles in the newest frame of the main canvas. Every
 * candle is painted as a wick and then a body, both in its own colour, so
 * the first of each pair marks the candle.
 */
function candleWicks(
  ctx: Fake2DContext | undefined,
  width = PLOT_WIDTH,
): number[] {
  const candles = lastFrame(ctx, width).filter(
    (call) =>
      call.op === 'fillRect' &&
      (call.style.fillStyle === '#089981' ||
        call.style.fillStyle === '#f23645') &&
      // The close tag sits on the price axis, right of the drawing area.
      (call.args[0] as number) < width - AXIS_WIDTH,
  )
  return candles
    .filter((_, index) => index % 2 === 0)
    .map((call) => call.args[0] as number)
}

function candleRects(
  ctx: Fake2DContext | undefined,
  width = PLOT_WIDTH,
): number[][] {
  return lastFrame(ctx, width)
    .filter(
      (call) =>
        call.op === 'fillRect' &&
        (call.style.fillStyle === '#089981' ||
          call.style.fillStyle === '#f23645') &&
        (call.args[0] as number) < width - AXIS_WIDTH,
    )
    .map((call) => call.args.slice(0, 4) as number[])
}

const candleCount = (ctx: Fake2DContext | undefined, width?: number): number =>
  candleWicks(ctx, width).length

/** Geometry of Fibonacci level strokes in the newest main-canvas frame. */
function fibonacciLevelPaths(ctx: Fake2DContext | undefined) {
  const calls = lastFrame(ctx)
  const paths: { x: number; y: number }[][] = []
  for (let index = 0; index < calls.length; index++) {
    const label = calls[index]!
    if (
      label.op !== 'fillText' ||
      typeof label.args[0] !== 'string' ||
      !label.args[0].includes('%')
    )
      continue
    let stroke = index - 1
    while (stroke >= 0 && calls[stroke]!.op !== 'stroke') stroke--
    let begin = stroke - 1
    while (begin >= 0 && calls[begin]!.op !== 'beginPath') begin--
    if (begin < 0) continue
    const points = calls
      .slice(begin, stroke)
      .filter((call) => call.op === 'moveTo' || call.op === 'lineTo')
      .map((call) => ({ x: call.args[0] as number, y: call.args[1] as number }))
    if (points.length === 2) paths.push(points)
  }
  return paths
}

/** Waits until the canvas has painted another frame. */
function nextFrame(canvas: HTMLCanvasElement): Promise<void> {
  const before = contexts.get(canvas)?.calls.length ?? 0
  return waitFor(
    () => expect((contexts.get(canvas)?.calls.length ?? 0) > before).toBe(true),
    { timeout: 3000 },
  )
}

/** The interval button of the top toolbar. */
function intervalTrigger(container: HTMLElement): HTMLElement {
  const trigger = container.querySelector<HTMLElement>(
    '.tc-chart__top .tc-btn[aria-haspopup="menu"]',
  )
  if (!trigger) throw new Error('the interval button is missing')
  return trigger
}

/** Picks an interval from the top toolbar menu. */
async function chooseInterval(
  container: HTMLElement,
  interval: Interval,
): Promise<void> {
  fireEvent.click(intervalTrigger(container))
  const item = await screen.findByRole('menuitemradio', {
    name: intervalLabel(interval),
  })
  fireEvent.click(item)
  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
}

/** Drags the plot to the right by `dx` pixels, revealing earlier bars. */
function drag(overlay: HTMLCanvasElement, dx: number): void {
  overlay.dispatchEvent(
    new MouseEvent('pointerdown', {
      bubbles: true,
      clientX: 400,
      clientY: 100,
    }),
  )
  overlay.dispatchEvent(
    new MouseEvent('pointermove', {
      bubbles: true,
      clientX: 400 + dx,
      clientY: 100,
    }),
  )
  overlay.dispatchEvent(
    new MouseEvent('pointerup', {
      bubbles: true,
      clientX: 400 + dx,
      clientY: 100,
    }),
  )
}

const rect = (partial: Partial<DOMRect>): DOMRect =>
  ({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    width: 0,
    height: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
    ...partial,
  }) as DOMRect

// The properties of the Fullscreen API, all optional as far as the tests are
// concerned: jsdom has none of them.
type FullscreenHost = {
  fullscreenEnabled?: boolean
  fullscreenElement?: Element | null
  exitFullscreen?: () => Promise<void>
  requestFullscreen?: () => Promise<void>
}

/** Installs a working Fullscreen API in jsdom; returns the exit spy. */
function installFullscreen(): ReturnType<typeof vi.fn> {
  let element: Element | null = null
  Object.defineProperty(document, 'fullscreenEnabled', {
    configurable: true,
    get: () => true,
  })
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => element,
  })
  const exit = vi.fn(() => {
    element = null
    document.dispatchEvent(new Event('fullscreenchange'))
    return Promise.resolve()
  })
  ;(document as unknown as FullscreenHost).exitFullscreen = exit
  const prototype = HTMLDivElement.prototype as unknown as FullscreenHost
  prototype.requestFullscreen = () => {
    element = document.querySelector('.tc-chart')
    document.dispatchEvent(new Event('fullscreenchange'))
    return Promise.resolve()
  }
  return exit
}

function removeFullscreen(): void {
  // The DOM types call these readonly and required; jsdom does not have them.
  const doc = document as unknown as FullscreenHost
  delete doc.fullscreenEnabled
  delete doc.fullscreenElement
  delete doc.exitFullscreen
  delete (HTMLDivElement.prototype as unknown as FullscreenHost)
    .requestFullscreen
}

describe('TradingChart shell', () => {
  it('renders the root as a named group with the theme class and variables', () => {
    render(<TradingChart />)
    const root = screen.getByRole('group', { name: 'DEMO chart' })
    expect(root).toHaveClass('tc-chart', 'tc-chart--light')
    expect(root.style.getPropertyValue('--tc-background')).toBe('#ffffff')
    expect(root.style.getPropertyValue('--tc-up-color')).toBe('#089981')
  })

  it('merges extra class names after the base classes', () => {
    render(<TradingChart className="demo extra" />)
    expect(screen.getByRole('group', { name: 'DEMO chart' })).toHaveClass(
      'tc-chart',
      'tc-chart--light',
      'demo',
      'extra',
    )
  })

  it('names the symbol and the interval of the plotted area', () => {
    render(<TradingChart symbol="ACME" defaultInterval="1D" />)
    expect(
      screen.getByRole('img', {
        name: 'ACME 1D candlestick chart with 6000 bars',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '1 day' })).toBeInTheDocument()
  })

  it('injects a single stylesheet for any number of charts', () => {
    render(
      <>
        <TradingChart />
        <TradingChart />
      </>,
    )
    const sheets = document.head.querySelectorAll(`style#${STYLE_ELEMENT_ID}`)
    expect(sheets).toHaveLength(1)
    expect(sheets[0].textContent).toContain('.tc-chart__top')
  })

  it('works under StrictMode', async () => {
    const { main } = await mountChart(
      <StrictMode>
        <TradingChart data={data} />
      </StrictMode>,
    )
    expect(candleCount(contexts.get(main))).toBe(3)
  })
})

describe('TradingChart theme', () => {
  it('paints with the dark theme and keeps the view when the theme changes', async () => {
    const { main, overlay, rerender } = await mountChart(
      <TradingChart theme="dark" />,
    )
    const root = screen.getByRole('group', { name: 'DEMO chart' })
    expect(root).toHaveClass('tc-chart--dark')
    expect(root.style.getPropertyValue('--tc-background')).toBe(
      darkTheme.background,
    )
    expect(lastFrame(contexts.get(main))[0].style.fillStyle).toBe(
      darkTheme.background,
    )
    const initial = candleWicks(contexts.get(main))
    fireEvent.wheel(overlay, { clientX: 400, deltaY: -100 })
    drag(overlay, 120)
    await nextFrame(main)
    const wicks = candleWicks(contexts.get(main))
    expect(wicks).not.toEqual(initial)
    const labels = () =>
      lastFrame(contexts.get(main))
        .filter((call) => call.op === 'fillText')
        .map((call) => call.args)
    const visibleLabels = labels()

    rerender(<TradingChart theme="light" />)
    await nextFrame(main)
    expect(root).toHaveClass('tc-chart--light')
    expect(root).not.toHaveClass('tc-chart--dark')
    expect(root.style.getPropertyValue('--tc-background')).toBe('#ffffff')
    expect(lastFrame(contexts.get(main))[0].style.fillStyle).toBe('#ffffff')
    expect(candleWicks(contexts.get(main))).toEqual(wicks)
    expect(labels()).toEqual(visibleLabels)
  })
})

describe('TradingChart data', () => {
  it('shows a retryable history error and recovers without synthetic fallback', async () => {
    const minute = 60_000
    const base = Math.floor(Date.now() / minute) * minute - 2 * minute
    const bars: Bar[] = Array.from({ length: 3 }, (_, index) => ({
      time: base + index * minute,
      open: 10,
      high: 12,
      low: 9,
      close: 11,
      volume: 20,
    }))
    const { feed, getBars } = createLayoutDatafeed(async (symbol) =>
      layoutSymbolInfo(symbol),
    )
    getBars
      .mockRejectedValueOnce(new Error('secret provider URL'))
      .mockResolvedValueOnce({ bars, noData: true })
    const { main } = await mountChart(
      <TradingChart datafeed={feed} defaultInterval="1m" />,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load chart history.',
    )
    expect(screen.getByRole('img', { name: /with 0 bars/ })).toBeInTheDocument()
    expect(screen.getByRole('alert')).not.toHaveTextContent(
      'secret provider URL',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Retry history load' }))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(screen.getByRole('img', { name: /with 3 bars/ })).toBeInTheDocument()
    await waitFor(() => expect(candleCount(contexts.get(main))).toBe(3))
    expect(getBars).toHaveBeenCalledTimes(2)
  })

  it('reports symbol resolution failure and retries before loading history', async () => {
    const minute = 60_000
    const base = Math.floor(Date.now() / minute) * minute - minute
    const bars: Bar[] = [0, 1].map((index) => ({
      time: base + index * minute,
      open: 10,
      high: 12,
      low: 9,
      close: 11,
      volume: 20,
    }))
    let resolveCalls = 0
    let historyCalls = 0
    let subscriptionCalls = 0
    const feed: Datafeed = {
      onReady: async () => ({ baseInterval: '1m' }),
      searchSymbols: async () => [],
      resolveSymbol: async (symbol) => {
        resolveCalls += 1
        if (resolveCalls === 1) throw new Error('secret provider response')
        return layoutSymbolInfo(symbol)
      },
      getBars: async () => {
        historyCalls += 1
        return { bars, noData: true }
      },
      subscribeBars: () => {
        subscriptionCalls += 1
      },
      unsubscribeBars: () => {},
    }
    const { main } = await mountChart(
      <TradingChart datafeed={feed} defaultInterval="1m" />,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not connect to chart data.',
    )
    expect(screen.getByRole('img', { name: /with 0 bars/ })).toBeInTheDocument()
    expect(screen.getByRole('alert')).not.toHaveTextContent(
      'secret provider response',
    )
    expect(historyCalls).toBe(0)
    expect(subscriptionCalls).toBe(0)
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry datafeed connection' }),
    )
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(screen.getByRole('img', { name: /with 2 bars/ })).toBeInTheDocument()
    await waitFor(() => expect(candleCount(contexts.get(main))).toBe(2))
    expect(resolveCalls).toBe(2)
    expect(historyCalls).toBe(1)
    expect(subscriptionCalls).toBe(1)
  })

  it('shows a non-retryable empty-history status that clears on a live bar', async () => {
    const minute = 60_000
    let publishBar: ((bar: Bar) => void) | null = null
    const feed: Datafeed = {
      onReady: async () => ({ baseInterval: '1m' }),
      searchSymbols: async () => [],
      resolveSymbol: async (symbol) => layoutSymbolInfo(symbol),
      getBars: async () => ({ bars: [], noData: true }),
      subscribeBars: (_info, onBar) => {
        publishBar = onBar
      },
      unsubscribeBars: () => {},
    }
    const { main } = await mountChart(
      <TradingChart datafeed={feed} defaultInterval="1m" />,
    )
    expect(await screen.findByRole('status')).toHaveTextContent(
      'No chart history is available.',
    )
    expect(
      screen.queryByRole('button', { name: 'Retry history load' }),
    ).toBeNull()
    expect(screen.getByRole('img', { name: /with 0 bars/ })).toBeInTheDocument()

    const bar: Bar = {
      time: Math.floor(Date.now() / minute) * minute,
      open: 10,
      high: 12,
      low: 9,
      close: 11,
      volume: 20,
    }
    await act(async () => publishBar?.(bar))
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    expect(screen.getByRole('img', { name: /with 1 bars/ })).toBeInTheDocument()
    await waitFor(() => expect(candleCount(contexts.get(main))).toBe(1))
  })

  it('warns on live stream disconnect and retries without reloading history', async () => {
    const minute = 60_000
    const base = Math.floor(Date.now() / minute) * minute - minute
    const bars: Bar[] = [0, 1].map((index) => ({
      time: base + index * minute,
      open: 10,
      high: 12,
      low: 9,
      close: 11,
      volume: 20,
    }))
    const statusCallbacks: Array<
      NonNullable<Parameters<Datafeed['subscribeBars']>[3]>
    > = []
    const barCallbacks: Array<(bar: Bar) => void> = []
    const subscriberIds: string[] = []
    const unsubscribed: string[] = []
    let historyCalls = 0
    const feed: Datafeed = {
      onReady: async () => ({ baseInterval: '1m' }),
      searchSymbols: async () => [],
      resolveSymbol: async (symbol) => layoutSymbolInfo(symbol),
      getBars: async () => {
        historyCalls += 1
        return { bars, noData: true }
      },
      subscribeBars: (_info, onBar, subscriberId, onStatus) => {
        subscriberIds.push(subscriberId)
        barCallbacks.push(onBar)
        if (onStatus) statusCallbacks.push(onStatus)
        onStatus?.('connected')
      },
      unsubscribeBars: (subscriberId) => {
        unsubscribed.push(subscriberId)
      },
    }
    const { main } = await mountChart(
      <TradingChart datafeed={feed} defaultInterval="1m" />,
    )
    await waitFor(() => expect(candleCount(contexts.get(main))).toBe(2))
    expect(historyCalls).toBe(1)

    act(() => statusCallbacks[0]!('disconnected'))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Live updates disconnected.',
    )
    expect(candleCount(contexts.get(main))).toBe(2)
    fireEvent.click(screen.getByRole('button', { name: 'Retry live updates' }))
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    expect(subscriberIds).toHaveLength(2)
    expect(subscriberIds[1]).not.toBe(subscriberIds[0])
    expect(unsubscribed).toEqual([subscriberIds[0]])
    expect(historyCalls).toBe(1)

    act(() => {
      statusCallbacks[0]!('disconnected')
      barCallbacks[0]({
        ...bars[1]!,
        time: base + 2 * minute,
        close: 12,
        open: 11,
      })
    })
    expect(screen.queryByRole('status')).toBeNull()
    expect(candleCount(contexts.get(main))).toBe(2)
    act(() =>
      barCallbacks[1]({
        ...bars[1]!,
        time: base + 2 * minute,
        close: 12,
        open: 11,
      }),
    )
    await waitFor(() => expect(candleCount(contexts.get(main))).toBe(3))
    expect(historyCalls).toBe(1)
  })

  it('uses resolved SymbolInfo tick precision for automatic raw-price readouts', async () => {
    const minute = 60_000
    const base = Math.floor(Date.now() / minute) * minute - minute
    const tickBars: Bar[] = [0, 1].map((index) => ({
      time: base + index * minute,
      open: 1.2345,
      high: 2,
      low: 1,
      close: 1.2345,
      volume: 10,
    }))
    const { feed, getBars } = createLayoutDatafeed(async (symbol) => ({
      ...layoutSymbolInfo(symbol),
      priceScale: 10_000,
      minMove: 1,
    }))
    getBars.mockResolvedValue({ bars: tickBars, noData: true })
    const onCrosshairMove = vi.fn()
    const { overlay, rerender } = await mountChart(
      <TradingChart
        datafeed={feed}
        defaultInterval="1m"
        onCrosshairMove={onCrosshairMove}
      />,
    )
    const legendClose = () =>
      document.querySelector('.tc-legend__field--close .tc-legend__value')
        ?.textContent
    await waitFor(() => expect(legendClose()).toBe('1.2345'))
    fireEvent.pointerMove(overlay, {
      clientX: 300,
      clientY: 220,
    })
    await waitFor(() =>
      expect(onCrosshairMove).toHaveBeenCalledWith(
        expect.objectContaining({
          bar: expect.objectContaining({ close: 1.2345 }),
        }),
      ),
    )
    rerender(
      <TradingChart
        datafeed={feed}
        defaultInterval="1m"
        onCrosshairMove={onCrosshairMove}
        pricePrecision={2}
      />,
    )
    await waitFor(() => expect(legendClose()).toBe('1.23'))

    rerender(
      <TradingChart
        datafeed={feed}
        defaultInterval="1m"
        onCrosshairMove={onCrosshairMove}
      />,
    )
    await waitFor(() => expect(legendClose()).toBe('1.2345'))
  })

  it('creates, triggers and clears a local price alert', async () => {
    const minute = 60_000
    const base = Math.floor(Date.now() / minute) * minute - 2 * minute
    const alertBars: Bar[] = Array.from({ length: 3 }, (_, index) => ({
      time: base + index * minute,
      open: 100,
      high: 101,
      low: 99,
      close: 100,
      volume: 10,
    }))
    let publishBar: ((bar: Bar) => void) | null = null
    const feed: Datafeed = {
      onReady: async () => ({ baseInterval: '1m' }),
      searchSymbols: async () => [],
      resolveSymbol: async (symbol) => ({
        ...layoutSymbolInfo(symbol),
        priceScale: 10_000,
        minMove: 1,
      }),
      getBars: async () => ({ bars: alertBars, noData: true }),
      subscribeBars: (_info, onBar) => {
        publishBar = onBar
      },
      unsubscribeBars: () => {},
    }
    const onPriceAlert = vi.fn()
    const { main, overlay, rerender } = await mountChart(
      <TradingChart
        datafeed={feed}
        defaultInterval="1m"
        onPriceAlert={onPriceAlert}
      />,
    )
    await waitFor(() => expect(publishBar).not.toBeNull())
    await waitFor(() =>
      expect(candleCount(contexts.get(main))).toBeGreaterThan(0),
    )
    const x = candleWicks(contexts.get(main))[1]! + 0.5
    fireEvent.contextMenu(overlay, {
      button: 2,
      clientX: x,
      clientY: 120,
    })
    fireEvent.click(screen.getByRole('menuitem', { name: 'Add price alert' }))
    const priceInput = (await screen.findByRole('spinbutton', {
      name: 'Alert price',
    })) as HTMLInputElement
    expect(Number(priceInput.value)).toBeGreaterThan(0)
    fireEvent.change(priceInput, { target: { value: '101' } })
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Crossing direction' }),
      {
        target: { value: 'up' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Create price alert' }))
    expect(
      screen.getByRole('list', { name: 'Price alerts' }),
    ).toHaveTextContent('101.0000 · Crosses up · Active')
    const secondPriceInput = (await screen.findByRole('spinbutton', {
      name: 'Alert price',
    })) as HTMLInputElement
    fireEvent.change(secondPriceInput, { target: { value: '101' } })
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Crossing direction' }),
      { target: { value: 'either' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Create price alert' }))
    await waitFor(() =>
      expect(
        lastFrame(contexts.get(main)).some(
          (call) =>
            call.op === 'stroke' &&
            call.style.strokeStyle === lightTheme.upColor &&
            String(call.style.lineDash) === '6,4',
        ),
      ).toBe(true),
    )

    await act(async () => {
      publishBar?.({ ...alertBars[2]!, high: 102, close: 101 })
    })
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'DEMO price alert 101.0000 crossed up',
      ),
    )
    expect(onPriceAlert).toHaveBeenCalledTimes(2)
    expect(onPriceAlert.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        alertId: 'price-alert-1',
        symbol: 'DEMO',
        price: 101,
        direction: 'up',
        time: alertBars[2]!.time,
        bar: expect.objectContaining({ close: 101 }),
      }),
    )
    expect(onPriceAlert.mock.calls[1]?.[0]).toEqual(
      expect.objectContaining({
        alertId: 'price-alert-2',
        symbol: 'DEMO',
        price: 101,
        direction: 'either',
        time: alertBars[2]!.time,
        bar: expect.objectContaining({ close: 101 }),
      }),
    )
    expect(
      screen.getByRole('list', { name: 'Price alerts' }),
    ).toHaveTextContent('101.0000 · Crosses up · Triggered')
    await waitFor(() =>
      expect(
        lastFrame(contexts.get(main)).some(
          (call) =>
            call.op === 'stroke' &&
            call.style.strokeStyle === lightTheme.upColor &&
            String(call.style.lineDash) === '6,4',
        ),
      ).toBe(false),
    )
    await act(async () => {
      publishBar?.({
        ...alertBars[2]!,
        time: alertBars[2]!.time + 1,
        close: 99,
      })
      publishBar?.({
        ...alertBars[2]!,
        time: alertBars[2]!.time + 2,
        close: 102,
      })
    })
    expect(onPriceAlert).toHaveBeenCalledTimes(2)

    rerender(<TradingChart datafeed={feed} defaultInterval="1m" symbol="ALT" />)
    await screen.findByText('No price alerts yet.')
  })

  it('disables adding price alerts while Bar Replay is active', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    const startX = candleWicks(contexts.get(main))[1]! + 0.5
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: startX,
      clientY: 120,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: startX,
      clientY: 120,
    })
    await screen.findByLabelText('Replay position')
    fireEvent.contextMenu(overlay, {
      button: 2,
      clientX: startX,
      clientY: 120,
    })
    expect(
      screen.getByRole('menuitem', { name: 'Add price alert' }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('does not emit price-alert callbacks for replayed historical closes', async () => {
    const onPriceAlert = vi.fn()
    const { main, overlay } = await mountChart(
      <TradingChart data={data} onPriceAlert={onPriceAlert} />,
    )
    const candleXs = candleWicks(contexts.get(main))
    fireEvent.contextMenu(overlay, {
      button: 2,
      clientX: candleXs[1]! + 0.5,
      clientY: 100,
    })
    fireEvent.click(screen.getByRole('menuitem', { name: 'Add price alert' }))
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Alert price' }), {
      target: { value: '109' },
    })
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Crossing direction' }),
      {
        target: { value: 'up' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Create price alert' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }))

    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: candleXs[0]! + 0.5,
      clientY: 100,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: candleXs[0]! + 0.5,
      clientY: 100,
    })
    await screen.findByLabelText('Replay position')
    expect(onPriceAlert).not.toHaveBeenCalled()
  })

  it('renders and updates an optional watermark without changing the viewport', async () => {
    const { main, rerender } = await mountChart(<TradingChart data={data} />)
    expect(
      lastFrame(contexts.get(main)).some(
        (call) => call.args[0] === 'Sample chart',
      ),
    ).toBe(false)
    const initialCandles = candleWicks(contexts.get(main))

    rerender(<TradingChart data={data} watermark="Sample chart" />)
    await waitFor(() =>
      expect(
        lastFrame(contexts.get(main)).some(
          (call) => call.op === 'fillText' && call.args[0] === 'Sample chart',
        ),
      ).toBe(true),
    )
    expect(candleWicks(contexts.get(main))).toEqual(initialCandles)
    rerender(<TradingChart data={data} watermark="Another chart" />)
    await waitFor(() =>
      expect(
        lastFrame(contexts.get(main)).some(
          (call) => call.op === 'fillText' && call.args[0] === 'Another chart',
        ),
      ).toBe(true),
    )
    expect(
      lastFrame(contexts.get(main)).some(
        (call) => call.op === 'fillText' && call.args[0] === 'Sample chart',
      ),
    ).toBe(false)
    expect(candleWicks(contexts.get(main))).toEqual(initialCandles)
  })

  it('draws the built-in series without touching the network', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch')
    const xhr = vi.spyOn(XMLHttpRequest.prototype, 'open')
    const { main } = await mountChart(<TradingChart />)
    expect(candleCount(contexts.get(main))).toBeGreaterThan(600)
    expect(fetch).not.toHaveBeenCalled()
    expect(xhr).not.toHaveBeenCalled()
    fetch.mockRestore()
    xhr.mockRestore()
  })

  it('renders exactly the provided bars', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { main } = await mountChart(<TradingChart data={data} />)
    expect(candleCount(contexts.get(main))).toBe(3)
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })

  it('warns about unordered data but still renders', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { main } = await mountChart(
      <TradingChart data={[data[1], data[0], data[2]]} />,
    )
    expect(candleCount(contexts.get(main))).toBe(3)
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })

  it.each([
    { label: 'default', value: undefined, expected: 650 },
    { label: 'configured', value: 900, expected: 900 },
    { label: 'zero', value: 0, expected: 650 },
    { label: 'fractional', value: 650.5, expected: 650 },
    { label: 'too large', value: 6001, expected: 650 },
  ])(
    'shows the latest $expected bars for $label defaultVisibleBars',
    async ({ value, expected }) => {
      const { main } = await mountChart(
        <TradingChart data={series(1000)} defaultVisibleBars={value} />,
      )
      expect(candleCount(contexts.get(main))).toBe(expected)
    },
  )

  it('returns to the latest bar without resetting bar spacing or price scale', async () => {
    const onCrosshairMove = vi.fn()
    const { main, overlay } = await mountChart(
      <TradingChart data={series(1000)} onCrosshairMove={onCrosshairMove} />,
    )
    expect(
      screen.queryByRole('button', { name: 'Go to latest bar' }),
    ).not.toBeInTheDocument()
    const percentScale = screen.getByRole('button', { name: 'Percent scale' })
    fireEvent.click(percentScale)
    await waitFor(() =>
      expect(percentScale).toHaveAttribute('aria-pressed', 'true'),
    )

    dragPlot(overlay, [200, 120], [600, 120])
    const goToLatest = await screen.findByRole('button', {
      name: 'Go to latest bar',
    })
    const historyWicks = candleWicks(contexts.get(main))
    const historicalSpacing = historyWicks[1]! - historyWicks[0]!
    fireEvent.pointerMove(overlay, {
      pointerType: 'mouse',
      clientX: PLOT_WIDTH / 2,
      clientY: 120,
    })
    await waitFor(() => expect(onCrosshairMove).toHaveBeenCalled())

    fireEvent.click(goToLatest)
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Go to latest bar' }),
      ).not.toBeInTheDocument(),
    )
    const latestWicks = candleWicks(contexts.get(main))
    const latestSpacing = latestWicks[1]! - latestWicks[0]!
    expect(latestWicks).toHaveLength(historyWicks.length)
    expect(latestSpacing).toBeCloseTo(historicalSpacing, 3)
    expect(PLOT_WIDTH - AXIS_WIDTH - latestWicks.at(-1)!).toBeLessThan(
      latestSpacing * 2,
    )
    expect(percentScale).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(onCrosshairMove).toHaveBeenLastCalledWith(null))
  })

  it('reports a latest-range request and leaves a controlled view unchanged', async () => {
    const bars = series(1000)
    const range = { from: bars[100]!.time, to: bars[400]!.time }
    const onVisibleTimeRangeChange = vi.fn()
    const { main } = await mountChart(
      <TradingChart
        data={bars}
        visibleTimeRange={range}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
      />,
    )
    const visibleBefore = candleWicks(contexts.get(main))
    const goToLatest = await screen.findByRole('button', {
      name: 'Go to latest bar',
    })
    fireEvent.click(goToLatest)
    await waitFor(() => expect(onVisibleTimeRangeChange).toHaveBeenCalledOnce())
    expect(onVisibleTimeRangeChange.mock.lastCall?.[0].to).toBeGreaterThan(
      range.to,
    )
    expect(candleWicks(contexts.get(main))).toEqual(visibleBefore)
    expect(
      screen.getByRole('button', { name: 'Go to latest bar' }),
    ).toBeInTheDocument()
  })

  it('synchronizes go-to-latest navigation across visible grid panels', async () => {
    const { overlays } = await mountGridPair(true, series(1000))
    dragPlot(overlays[0]!, [200, 120], [600, 120])
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: 'Go to latest bar' }),
      ).toHaveLength(2),
    )
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Go to latest bar' })[0]!,
    )
    await waitFor(() =>
      expect(
        screen.queryAllByRole('button', { name: 'Go to latest bar' }),
      ).toHaveLength(0),
    )
  })

  it('hides Go to latest without bars and while selecting Bar Replay', async () => {
    const emptyView = await mountChart(<TradingChart data={[]} />)
    expect(
      screen.queryByRole('button', { name: 'Go to latest bar' }),
    ).not.toBeInTheDocument()
    emptyView.unmount()

    const { overlay } = await mountChart(<TradingChart data={series(1000)} />)
    dragPlot(overlay, [200, 120], [600, 120])
    await screen.findByRole('button', { name: 'Go to latest bar' })
    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Go to latest bar' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('returns to the default view when the data changes', async () => {
    const bars = series(1000)
    const { main, overlay, rerender } = await mountChart(
      <TradingChart data={bars} defaultVisibleBars={900} />,
    )
    expect(candleCount(contexts.get(main))).toBe(900)
    const start = candleWicks(contexts.get(main))
    overlay.dispatchEvent(
      // Zooming out: three bars already sit at the widest spacing.
      new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        deltaY: 120,
      }),
    )
    await nextFrame(main)
    expect(candleWicks(contexts.get(main))).not.toEqual(start)

    rerender(
      <TradingChart
        data={[...bars, { ...bars.at(-1)!, time: bars.at(-1)!.time + HOUR }]}
        defaultVisibleBars={900}
      />,
    )
    await waitFor(() => expect(candleCount(contexts.get(main))).toBe(900))
  })

  it('keeps the visible time range when the interval changes', async () => {
    const { main, container, overlay } = await mountChart(<TradingChart />)
    drag(overlay, 180)
    await nextFrame(main)
    const hourly = candleCount(contexts.get(main))
    expect(hourly).toBeGreaterThan(650)
    await chooseInterval(container, '15m')
    await waitFor(() =>
      expect(candleCount(contexts.get(main))).toBeGreaterThan(hourly * 3.8),
    )
    expect(candleCount(contexts.get(main))).toBeLessThan(hourly * 4.2)
  })

  it('returns to the default view on a double-click', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(1000)} defaultVisibleBars={900} />,
    )
    const start = candleWicks(contexts.get(main))
    expect(candleCount(contexts.get(main))).toBe(900)
    overlay.dispatchEvent(
      new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 120 }),
    )
    await nextFrame(main)
    expect(candleWicks(contexts.get(main))).not.toEqual(start)

    fireEvent.doubleClick(overlay)
    await waitFor(() => expect(candleWicks(contexts.get(main))).toEqual(start))
    expect(candleCount(contexts.get(main))).toBe(900)
  })

  it('falls back to the default view when the new series is too short', async () => {
    const { main, overlay, container } = await mountChart(
      <TradingChart defaultInterval="1D" />,
    )
    // Drag about a year of daily bars into view.
    drag(overlay, 400)
    await nextFrame(main)
    expect(candleCount(contexts.get(main))).toBeGreaterThan(650)
    await chooseInterval(container, '1h')
    await waitFor(() => expect(candleCount(contexts.get(main))).toBe(650))
  })
})

describe('TradingChart ranges', () => {
  it('applies external visibleTimeRange changes without reporting prop updates', async () => {
    const source = series(100)
    const firstRange = { from: source[20]!.time, to: source[40]!.time }
    const secondRange = { from: source[60]!.time, to: source[80]!.time }
    const onVisibleTimeRangeChange = vi.fn()
    const view = await mountChart(
      <TradingChart
        data={source}
        defaultVisibleBars={900}
        visibleTimeRange={firstRange}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
      />,
    )
    const before = lastTimeAxisLabels(contexts.get(view.main))
    expect(before.length).toBeGreaterThan(0)
    expect(onVisibleTimeRangeChange).not.toHaveBeenCalled()

    view.rerender(
      <TradingChart
        data={source}
        defaultVisibleBars={900}
        visibleTimeRange={secondRange}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
      />,
    )
    await waitFor(() =>
      expect(lastTimeAxisLabels(contexts.get(view.main))).not.toEqual(before),
    )
    expect(onVisibleTimeRangeChange).not.toHaveBeenCalled()
    const visibleBars = candleWicks(contexts.get(view.main)).length
    const wider = PLOT_WIDTH * 2
    Object.defineProperty(
      view.container.querySelector('.tc-chart__plot'),
      'clientWidth',
      { value: wider, configurable: true },
    )
    window.dispatchEvent(new Event('resize'))
    await waitFor(() => expect(view.main.width).toBe(wider))
    expect(candleWicks(contexts.get(view.main), wider)).toHaveLength(
      visibleBars,
    )
  })

  it('keeps a controlled visible range until the parent updates it', async () => {
    const source = series(100)
    const initialRange = { from: source[20]!.time, to: source[40]!.time }
    const onVisibleTimeRangeChange = vi.fn()
    const view = await mountChart(
      <TradingChart
        data={source}
        visibleTimeRange={initialRange}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
      />,
    )
    const before = lastTimeAxisLabels(contexts.get(view.main))
    onVisibleTimeRangeChange.mockClear()
    fireEvent.wheel(view.overlay, {
      clientX: 300,
      clientY: 200,
      deltaY: -120,
    })
    await waitFor(() => expect(onVisibleTimeRangeChange).toHaveBeenCalled())
    const requestedRange = onVisibleTimeRangeChange.mock.lastCall![0] as {
      from: number
      to: number
    }
    expect(requestedRange.to).toBeGreaterThan(requestedRange.from)
    await waitFor(() =>
      expect(lastTimeAxisLabels(contexts.get(view.main))).toEqual(before),
    )

    view.rerender(
      <TradingChart
        data={source}
        visibleTimeRange={requestedRange}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
      />,
    )
    await waitFor(() =>
      expect(lastTimeAxisLabels(contexts.get(view.main))).not.toEqual(before),
    )
    expect(onVisibleTimeRangeChange).toHaveBeenCalledTimes(1)
  })

  it('reports local visible range changes when no range prop is supplied', async () => {
    const source = series(100)
    const onVisibleTimeRangeChange = vi.fn()
    const { main, overlay } = await mountChart(
      <TradingChart
        data={source}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
      />,
    )
    onVisibleTimeRangeChange.mockClear()
    const before = candleWicks(contexts.get(main))
    fireEvent.wheel(overlay, { clientX: 300, clientY: 200, deltaY: -120 })
    await waitFor(() => expect(onVisibleTimeRangeChange).toHaveBeenCalled())
    await waitFor(() =>
      expect(candleWicks(contexts.get(main))).not.toEqual(before),
    )
    const range = onVisibleTimeRangeChange.mock.lastCall![0] as {
      from: number
      to: number
    }
    expect(range.to).toBeGreaterThan(range.from)
  })

  it('keeps the current view when an external range falls outside loaded data', async () => {
    const source = series(40)
    const onVisibleTimeRangeChange = vi.fn()
    await mountChart(
      <TradingChart
        data={source}
        visibleTimeRange={{
          from: source[0]!.time - 100 * HOUR,
          to: source[0]!.time - 50 * HOUR,
        }}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
      />,
    )
    expect(screen.getByRole('img')).toHaveAccessibleName(/chart with 40 bars/)
    expect(onVisibleTimeRangeChange).not.toHaveBeenCalled()
  })

  it('reports a synchronized range request without moving a controlled receiver', async () => {
    const bars = series(100)
    const requestedRange = { from: bars[20]!.time, to: bars[50]!.time }
    const onVisibleTimeRangeChange = vi.fn()
    const view = render(
      <TradingChartGrid defaultLayout="twoColumns" syncTimeScale>
        <TradingChart data={bars} symbol="DEMO" />
        <TradingChart
          data={bars}
          symbol="ACME"
          visibleTimeRange={requestedRange}
          onVisibleTimeRangeChange={onVisibleTimeRangeChange}
        />
      </TradingChartGrid>,
    )
    const plots = [
      ...view.container.querySelectorAll<HTMLElement>('.tc-chart__plot'),
    ]
    const mains = [
      ...view.container.querySelectorAll<HTMLCanvasElement>(
        'canvas.tc-chart__canvas',
      ),
    ]
    const overlays = [
      ...view.container.querySelectorAll<HTMLCanvasElement>(
        'canvas.tc-chart__overlay',
      ),
    ]
    for (const plot of plots) {
      Object.defineProperty(plot, 'clientWidth', {
        value: PLOT_WIDTH,
        configurable: true,
      })
      Object.defineProperty(plot, 'clientHeight', {
        value: PLOT_HEIGHT,
        configurable: true,
      })
    }
    window.dispatchEvent(new Event('resize'))
    await waitFor(() =>
      expect(mains.every((canvas) => canvas.width === PLOT_WIDTH)).toBe(true),
    )
    const sourceBefore = candleWicks(contexts.get(mains[0]!))
    const receiverBefore = candleWicks(contexts.get(mains[1]!))
    fireEvent.wheel(overlays[0]!, {
      clientX: PLOT_WIDTH / 2,
      clientY: PLOT_HEIGHT / 2,
      deltaY: -120,
    })
    await waitFor(() => expect(onVisibleTimeRangeChange).toHaveBeenCalled())
    expect(candleWicks(contexts.get(mains[0]!))).not.toEqual(sourceBefore)
    expect(candleWicks(contexts.get(mains[1]!))).toEqual(receiverBefore)
    const requested = onVisibleTimeRangeChange.mock.lastCall![0] as {
      from: number
      to: number
    }
    expect(requested.to).toBeGreaterThan(requested.from)
  })

  it('keeps a selected day at one day when the plot expands', async () => {
    const { container, main } = await mountChart(<TradingChart />)
    const tab = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    fireEvent.click(tab)
    await nextFrame(main)
    const before = candleCount(contexts.get(main))
    const wider = PLOT_WIDTH * 2
    Object.defineProperty(
      container.querySelector('.tc-chart__plot'),
      'clientWidth',
      { value: wider, configurable: true },
    )
    window.dispatchEvent(new Event('resize'))
    await nextFrame(main)
    expect(candleCount(contexts.get(main), wider)).toBe(before)
    expect(tab).toHaveAttribute('aria-pressed', 'true')
  })

  it('clears the selected range on wheel zoom', async () => {
    const { main, overlay } = await mountChart(<TradingChart />)
    const tab = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    fireEvent.click(tab)
    await nextFrame(main)
    expect(tab).toHaveAttribute('aria-pressed', 'true')
    fireEvent.wheel(overlay, { deltaY: -100, clientX: 400 })
    expect(tab).not.toHaveAttribute('aria-pressed')
  })

  it('switches to the range of a tab and highlights it until the view moves', async () => {
    const { main, overlay } = await mountChart(<TradingChart />)
    const tab = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    fireEvent.click(tab)
    expect(tab).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() =>
      expect(candleCount(contexts.get(main))).toBeGreaterThan(1400),
    )
    expect(candleCount(contexts.get(main))).toBeLessThan(1600)
    expect(screen.getByRole('button', { name: '1 minute' })).toBeInTheDocument()

    drag(overlay, 30)
    await waitFor(() => expect(tab).not.toHaveAttribute('aria-pressed'))
  })

  it('drops the highlight on a double-click and keeps the interval', async () => {
    const { main, overlay } = await mountChart(<TradingChart />)
    const tab = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    fireEvent.click(tab)
    await waitFor(() =>
      expect(candleCount(contexts.get(main))).toBeGreaterThan(1400),
    )

    fireEvent.doubleClick(overlay)
    await waitFor(() =>
      expect(candleCount(contexts.get(main))).toBeLessThan(660),
    )
    expect(candleCount(contexts.get(main))).toBeGreaterThanOrEqual(640)
    expect(tab).not.toHaveAttribute('aria-pressed')
    expect(screen.getByRole('img')).toHaveAccessibleName(
      'DEMO 1m candlestick chart with 6000 bars',
    )
  })

  it('drops the highlight when the interval is switched', async () => {
    const { container } = await mountChart(<TradingChart />)
    const tab = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    fireEvent.click(tab)
    expect(tab).toHaveAttribute('aria-pressed', 'true')
    await chooseInterval(container, '5m')
    expect(tab).not.toHaveAttribute('aria-pressed')
  })

  it('lets the consumer control the interval', async () => {
    const onIntervalChange = vi.fn()
    const { container, rerender } = await mountChart(
      <TradingChart interval="1h" onIntervalChange={onIntervalChange} />,
    )
    await chooseInterval(container, '5m')
    expect(onIntervalChange).toHaveBeenCalledWith('5m')
    // Until the props follow, the chart keeps showing the old interval.
    expect(intervalTrigger(container)).toHaveTextContent(/^1h/)

    rerender(<TradingChart interval="5m" onIntervalChange={onIntervalChange} />)
    expect(intervalTrigger(container)).toHaveTextContent(/^5m/)
    expect(
      screen.getByRole('img', {
        name: /DEMO 5m candlestick chart with 6000 bars/,
      }),
    ).toBeInTheDocument()
  })

  it('only requests the interval from a range tab while controlled', async () => {
    const onIntervalChange = vi.fn()
    await mountChart(
      <TradingChart interval="1h" onIntervalChange={onIntervalChange} />,
    )
    const tab = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    fireEvent.click(tab)
    expect(onIntervalChange).toHaveBeenCalledWith('1m')
    expect(tab).not.toHaveAttribute('aria-pressed')
  })

  it('disables the interval controls while showing uncontrolled data', async () => {
    const { container } = await mountChart(<TradingChart data={data} />)
    const trigger = intervalTrigger(container)
    const legendTrigger = screen.getByRole('button', {
      name: 'Interval: 1 hour',
    })
    const tab = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    for (const button of [trigger, legendTrigger, tab]) {
      expect(button).toHaveAttribute('aria-disabled', 'true')
      expect(button).toHaveAttribute('tabindex', '-1')
      expect(button).toHaveAttribute(
        'aria-description',
        expect.stringContaining('not available yet'),
      )
    }
    fireEvent.click(trigger)
    fireEvent.click(legendTrigger)
    fireEvent.click(tab)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(intervalTrigger(container)).toHaveTextContent(/^1h/)
  })
})

describe('TradingChart series styles', () => {
  function pick(label: string) {
    fireEvent.click(screen.getByRole('button', { name: /^Chart style:/ }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: label }))
  }

  it('requests a controlled selection and waits for the parent', () => {
    const onChartStyleChange = vi.fn()
    const { rerender } = render(
      <TradingChart
        data={data}
        chartStyle="bars"
        defaultChartStyle="line"
        onChartStyleChange={onChartStyleChange}
      />,
    )
    pick('Area')
    expect(onChartStyleChange).toHaveBeenCalledExactlyOnceWith('area')
    expect(screen.getByRole('img')).toHaveAccessibleName(/Bars chart/)
    rerender(
      <TradingChart
        data={data}
        chartStyle="area"
        onChartStyleChange={onChartStyleChange}
      />,
    )
    expect(screen.getByRole('img')).toHaveAccessibleName(/Area chart/)
  })

  it('displays the same derived prices in the legend and on the price axis', async () => {
    const raw = [
      { time: 1, open: 10, high: 16, low: 8, close: 14, volume: 50 },
      { time: 2, open: 15, high: 18, low: 13, close: 16, volume: 90 },
    ]
    const { main, container } = await mountChart(<TradingChart data={raw} />)
    pick('Heikin Ashi')
    await nextFrame(main)
    const row = container.querySelector('.tc-legend__row')
    expect(row).toHaveTextContent('O12.00H18.00L12.00C15.50+3.50')
    expect(
      lastFrame(contexts.get(main)).some(
        (call) => call.op === 'fillText' && call.args[0] === '15.50',
      ),
    ).toBe(true)
    pick('Candles')
    await nextFrame(main)
    expect(row).toHaveTextContent('O15.00H18.00L13.00C16.00+2.00')
  })

  it('preserves a panned, zoomed window across style switches', async () => {
    const { main, overlay } = await mountChart(<TradingChart />)
    fireEvent.wheel(overlay, { clientX: 300, deltaY: -120 })
    drag(overlay, 150)
    await nextFrame(main)
    const wicks = candleWicks(contexts.get(main))
    pick('Line')
    await nextFrame(main)
    expect(candleWicks(contexts.get(main))).toHaveLength(0)
    pick('Candles')
    await nextFrame(main)
    expect(candleWicks(contexts.get(main))).toEqual(wicks)
  })

  it('shows Line Break bars in source-time slots and retains raw-study alignment', async () => {
    const prices = [10, 11, 12, 13, 12.5, 11, 10]
    const source = prices.map((close, index) => ({
      time: END - (prices.length - 1 - index) * HOUR,
      open: close,
      high: close + 1,
      low: close - 1,
      close,
      volume: index + 1,
    }))
    await mountChart(
      <TradingChart
        data={source}
        defaultIndicators={[
          {
            instanceId: 'linebreak-sma',
            definitionId: 'sma',
            inputs: { period: 3 },
          },
        ]}
      />,
    )
    const study = screen.getByRole('group', { name: 'Moving Average values' })
    const sourceStudy = study.textContent
    pick('Line Break')
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(
        /Line Break chart with 7 bars/,
      ),
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Moving Average values' })
          .textContent,
      ).toBe(sourceStudy),
    )
  })

  it('shows ATR Renko bricks while keeping indicators on the source bars', async () => {
    const prices = [10, 12, 14, 10, 4]
    const source = prices.map((close, index) => ({
      time: END - (prices.length - 1 - index) * HOUR,
      open: close,
      high: close + 1,
      low: close - 1,
      close,
      volume: index + 1,
    }))
    await mountChart(
      <TradingChart
        data={source}
        defaultIndicators={[
          {
            instanceId: 'renko-sma',
            definitionId: 'sma',
            inputs: { period: 3 },
          },
        ]}
      />,
    )
    const study = screen.getByRole('group', { name: 'Moving Average values' })
    const sourceStudy = study.textContent
    pick('Renko')
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(
        /Renko chart with 2 bars/,
      ),
    )
    expect(
      screen.getByRole('button', { name: 'Chart style: Renko' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(study.textContent).toBe(sourceStudy))
    pick('Candles')
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(
        /candlestick chart with 5 bars/,
      ),
    )
    await waitFor(() => expect(study.textContent).toBe(sourceStudy))
  })

  it('shows Kagi steps in source-time slots and keeps indicators and crosshair on source bars', async () => {
    const closes = [100, 102, 103, 101.9, 100, 103.1, 99]
    const source = closes.map((close, index) => ({
      time: END - (closes.length - 1 - index) * HOUR,
      open: close,
      high: close + 1,
      low: close - 1,
      close,
      volume: index + 1,
    }))
    const onCrosshairMove = vi.fn()
    const { main, overlay } = await mountChart(
      <TradingChart
        data={source}
        defaultIndicators={[
          {
            instanceId: 'kagi-sma',
            definitionId: 'sma',
            inputs: { period: 3 },
          },
        ]}
        kagiReversalPercent={1}
        onCrosshairMove={onCrosshairMove}
      />,
    )
    const study = screen.getByRole('group', { name: 'Moving Average values' })
    const sourceStudy = study.textContent
    const sourceX = candleWicks(contexts.get(main))[3]! + 0.5
    pick('Kagi')
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(
        /Kagi chart with 7 bars/,
      ),
    )
    expect(
      screen.getByRole('button', { name: 'Chart style: Kagi' }),
    ).toBeInTheDocument()
    expect(study.textContent).toBe(sourceStudy)

    overlay.dispatchEvent(
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: sourceX,
        clientY: 100,
      }),
    )
    await waitFor(() => expect(onCrosshairMove).toHaveBeenCalled())
    expect(onCrosshairMove.mock.lastCall?.[0]).toEqual(
      expect.objectContaining({
        time: source[3]!.time,
        bar: expect.objectContaining(source[3]!),
      }),
    )
  })

  it('shows Point & Figure columns and maps crosshair to the source bar', async () => {
    const closes = [100, 101, 103, 102.5, 100, 98, 101]
    const source = closes.map((close, index) => ({
      time: END - (closes.length - 1 - index) * HOUR,
      open: close,
      high: close + 1,
      low: close - 1,
      close,
      volume: index + 1,
    }))
    const onCrosshairMove = vi.fn()
    const { main, overlay } = await mountChart(
      <TradingChart
        data={source}
        defaultIndicators={[
          {
            instanceId: 'point-figure-sma',
            definitionId: 'sma',
            inputs: { period: 3 },
          },
        ]}
        pointAndFigureBoxSizePercent={1}
        pointAndFigureReversalBoxes={3}
        onCrosshairMove={onCrosshairMove}
      />,
    )
    const study = screen.getByRole('group', { name: 'Moving Average values' })
    const sourceStudy = study.textContent
    pick('Point & Figure')
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(
        /Point & Figure chart with 3 bars/,
      ),
    )
    expect(
      screen.getByRole('button', { name: 'Chart style: Point & Figure' }),
    ).toBeInTheDocument()
    expect(study.textContent).toBe(sourceStudy)
    let oMark: FakeDrawCall | undefined
    await waitFor(
      () => {
        oMark = contexts
          .get(main)
          ?.calls.find(
            (call) =>
              call.op === 'arc' &&
              call.style.strokeStyle === lightTheme.downColor,
          )
        expect(oMark).toBeDefined()
      },
      { timeout: 3000 },
    )
    overlay.dispatchEvent(
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: Number(oMark?.args[0]),
        clientY: 100,
      }),
    )
    await waitFor(() =>
      expect(onCrosshairMove.mock.lastCall?.[0]).toEqual(
        expect.objectContaining({
          time: source[5]!.time,
          bar: expect.objectContaining(source[5]!),
        }),
      ),
    )
  })

  it('shows Range bars and maps crosshair time to the underlying source bar', async () => {
    const closes = [100, 101, 103, 99, 100]
    const source = closes.map((close, index) => ({
      time: END - (closes.length - 1 - index) * HOUR,
      open: close,
      high: close + 1,
      low: close - 1,
      close,
      volume: index + 1,
    }))
    const onCrosshairMove = vi.fn()
    const { main, overlay } = await mountChart(
      <TradingChart
        data={source}
        defaultIndicators={[
          {
            instanceId: 'range-sma',
            definitionId: 'sma',
            inputs: { period: 3 },
          },
        ]}
        rangeBarSizePercent={1}
        onCrosshairMove={onCrosshairMove}
      />,
    )
    const study = screen.getByRole('group', { name: 'Moving Average values' })
    const sourceStudy = study.textContent
    pick('Range')
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(
        /Range chart with 8 bars/,
      ),
    )
    expect(
      screen.getByRole('button', { name: 'Chart style: Range' }),
    ).toBeInTheDocument()
    expect(study.textContent).toBe(sourceStudy)
    let sourceX = 0
    await waitFor(
      () => {
        const wicks = candleWicks(contexts.get(main))
        expect(wicks.length).toBeGreaterThan(0)
        sourceX = wicks[0]!
      },
      { timeout: 3000 },
    )
    overlay.dispatchEvent(
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: sourceX,
        clientY: 100,
      }),
    )
    await waitFor(() => {
      const event = onCrosshairMove.mock.lastCall?.[0]
      expect(event).toBeTruthy()
      if (!event) return
      const sourceBar = source.find((bar) => bar.time === event.time)
      expect(sourceBar).toBeDefined()
      if (sourceBar)
        expect(event.bar).toEqual(expect.objectContaining(sourceBar))
    })
  })

  it('keeps the active range and style across theme changes', async () => {
    const { main, rerender } = await mountChart(
      <TradingChart defaultChartStyle="line" />,
    )
    const tab = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    fireEvent.click(tab)
    await nextFrame(main)
    pick('Baseline')
    rerender(<TradingChart theme="dark" />)
    expect(tab).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('img')).toHaveAccessibleName(/1m Baseline chart/)
  })
})

describe('TradingChart chart settings', () => {
  it('toggles horizontal and vertical grid lines independently and saves both settings', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const countGridLines = () =>
      lastFrame(contexts.get(main)).filter(
        (call) =>
          call.op === 'lineTo' &&
          call.style.strokeStyle === lightTheme.gridColor,
      ).length
    await waitFor(() => expect(countGridLines()).toBeGreaterThan(0))
    const initialCount = countGridLines()
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Appearance' }))
    const horizontal = screen.getByRole('checkbox', {
      name: 'Show horizontal grid lines',
    })
    const vertical = screen.getByRole('checkbox', {
      name: 'Show vertical grid lines',
    })
    expect(horizontal).toBeChecked()
    expect(vertical).toBeChecked()
    fireEvent.click(horizontal)
    await waitFor(() => expect(countGridLines()).toBeLessThan(initialCount))
    expect(countGridLines()).toBeGreaterThan(0)
    fireEvent.click(vertical)
    await waitFor(() => expect(countGridLines()).toBe(0))
    expect(
      lastFrame(contexts.get(main)).some((call) => call.op === 'fillText'),
    ).toBe(true)
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Chart settings' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'No chart grid' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content)).toMatchObject({
      showHorizontalGrid: false,
      showVerticalGrid: false,
    })
  })

  it('hides and restores only main price-pane volume bars', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const hasPricePaneVolume = () =>
      lastFrame(contexts.get(main)).some(
        (call) =>
          call.op === 'fillRect' &&
          (call.style.fillStyle === lightTheme.volumeUpColor ||
            call.style.fillStyle === lightTheme.volumeDownColor),
      )
    await waitFor(() => expect(hasPricePaneVolume()).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Status line' }))
    const overlayVolume = screen.getByRole('checkbox', {
      name: 'Show volume bars in price plot',
    })
    expect(overlayVolume).toBeChecked()
    fireEvent.click(overlayVolume)
    await waitFor(() => expect(hasPricePaneVolume()).toBe(false))
    expect(screen.getByRole('checkbox', { name: 'Show volume' })).toBeChecked()
    fireEvent.click(overlayVolume)
    await waitFor(() => expect(hasPricePaneVolume()).toBe(true))
    fireEvent.click(overlayVolume)
    await waitFor(() => expect(hasPricePaneVolume()).toBe(false))
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Chart settings' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Hidden price volume' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).showVolumeOverlay).toBe(false)
  })

  it('hides and restores the last-price guide while keeping legend readings', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const hasLatestGuide = () =>
      lastFrame(contexts.get(main)).some(
        (call) =>
          call.op === 'lineTo' &&
          String(call.style.lineDash) === '1,3' &&
          (call.style.strokeStyle === lightTheme.upColor ||
            call.style.strokeStyle === lightTheme.downColor),
      )
    await waitFor(() => expect(hasLatestGuide()).toBe(true))
    const legendClose = () =>
      document.querySelector('.tc-legend__field--close')?.textContent
    const closeReading = legendClose()
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Scales' }))
    const checkbox = screen.getByRole('checkbox', {
      name: 'Show last price line',
    })
    expect(checkbox).toBeChecked()
    fireEvent.click(checkbox)
    await waitFor(() => expect(hasLatestGuide()).toBe(false))
    expect(legendClose()).toBeDefined()
    expect(legendClose()).toBe(closeReading)
    fireEvent.click(checkbox)
    await waitFor(() => expect(hasLatestGuide()).toBe(true))
    fireEvent.click(checkbox)
    await waitFor(() => expect(hasLatestGuide()).toBe(false))
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Chart settings' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Hidden last price line' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).showLastPriceLine).toBe(false)
  })

  it('changes status visibility and theme from the dialog and keeps changes after close', async () => {
    const { container } = await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Status line' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show volume' }))
    expect(container.querySelectorAll('.tc-legend__row')).toHaveLength(1)
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Chart settings' }), {
      key: 'Escape',
    })
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Appearance' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }))
    expect(screen.getByRole('group', { name: 'DEMO chart' })).toHaveClass(
      'tc-chart--dark',
    )
    expect(container.querySelectorAll('.tc-legend__row')).toHaveLength(1)
  })
})

describe('TradingChart chrome', () => {
  const LATER_CONTROLS = [
    'Compare',
    'Undo',
    'Redo',
    'Save chart layout',
    'Chart layouts',
  ]

  it('keeps later controls unavailable and opens the supported snapshot menu', async () => {
    render(<TradingChart />)
    for (const name of LATER_CONTROLS) {
      const button = screen.getByRole('button', { name })
      expect(button).toHaveAttribute('data-tooltip', name)
      expect(button).toHaveAttribute('aria-disabled', 'true')
      expect(button).toHaveAttribute('tabindex', '-1')
      expect(button).toHaveAttribute(
        'aria-description',
        name === 'Compare'
          ? 'Requires a connected datafeed'
          : name === 'Undo'
            ? 'Nothing to undo'
            : name === 'Redo'
              ? 'Nothing to redo'
              : expect.stringContaining('not available yet'),
      )
    }
    const snapshot = screen.getByRole('button', { name: 'Snapshot' })
    await waitFor(() =>
      expect(snapshot).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(snapshot)
    const snapshotMenu = await screen.findByRole('menu', {
      name: 'Snapshot options',
    })
    expect(
      within(snapshotMenu).getByRole('menuitem', { name: 'Download image' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(snapshotMenu, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    for (const button of screen.getAllByRole('button')) {
      if (button.getAttribute('aria-disabled') === 'true')
        fireEvent.click(button)
    }
    expect(screen.getByRole('img')).toHaveAccessibleName(
      'DEMO 1h candlestick chart with 6000 bars',
    )
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens Indicator templates when storage is available and disables them when storage is null', async () => {
    const storage = createIndicatorTemplateStorage([])
    render(<TradingChart indicatorTemplateStorage={storage} />)
    const button = screen.getByRole('button', { name: 'Indicator templates' })
    await waitFor(() =>
      expect(button).not.toHaveAttribute('aria-disabled', 'true'),
    )
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    fireEvent.click(button)
    const dialog = await screen.findByRole('dialog', {
      name: 'Indicator templates',
    })
    expect(dialog).toHaveTextContent('No saved indicator templates yet.')
    fireEvent.keyDown(dialog, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    cleanup()
    render(<TradingChart indicatorTemplateStorage={null} />)
    const unavailable = screen.getByRole('button', {
      name: 'Indicator templates',
    })
    expect(unavailable).toHaveAttribute('aria-disabled', 'true')
    expect(unavailable).toHaveAttribute(
      'aria-description',
      'Indicator template storage is unavailable',
    )
  })

  it('zooms to a selected price area without adding a drawing', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const initialCandles = candleWicks(context)
    expect(initialCandles).toHaveLength(40)
    const zoomButton = screen.getByRole('button', { name: 'Zoom in' })
    const percentButton = screen.getByRole('button', { name: 'Percent scale' })
    fireEvent.click(percentButton)
    await waitFor(() =>
      expect(percentButton).toHaveAttribute('aria-pressed', 'true'),
    )
    fireEvent.click(zoomButton)
    expect(zoomButton).toHaveAttribute('aria-pressed', 'true')

    fireEvent.pointerDown(overlay, { button: 0, clientX: 120, clientY: 100 })
    fireEvent.pointerMove(overlay, { clientX: 500, clientY: 320 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 500, clientY: 320 })
    await waitFor(() => {
      expect(candleWicks(context).length).toBeLessThan(initialCandles.length)
    })
    expect(percentButton).toHaveAttribute('aria-pressed', 'true')
    expect(zoomButton).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('ignores a short Zoom in drag and exits to Cursor on Escape', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const chart = screen.getByRole('img')
    const context = contexts.get(main)
    const initialCandles = candleWicks(context)
    const zoomButton = screen.getByRole('button', { name: 'Zoom in' })
    fireEvent.click(zoomButton)

    fireEvent.pointerDown(overlay, { button: 0, clientX: 180, clientY: 150 })
    fireEvent.pointerMove(overlay, { clientX: 184, clientY: 154 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 184, clientY: 154 })
    expect(candleWicks(context)).toEqual(initialCandles)
    expect(zoomButton).toHaveAttribute('aria-pressed', 'true')

    fireEvent.pointerDown(overlay, { button: 0, clientX: 150, clientY: 120 })
    fireEvent.pointerMove(overlay, { clientX: 460, clientY: 330 })
    fireEvent.keyDown(chart, { key: 'Escape' })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 460, clientY: 330 })
    await waitFor(() =>
      expect(zoomButton).not.toHaveAttribute('aria-pressed', 'true'),
    )
    expect(candleWicks(context)).toEqual(initialCandles)
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('cancels a Zoom in preview when another tool is selected', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const initialCandles = candleWicks(context)
    const zoomButton = screen.getByRole('button', { name: 'Zoom in' })
    fireEvent.click(zoomButton)
    fireEvent.pointerDown(overlay, { button: 0, clientX: 140, clientY: 120 })
    fireEvent.pointerMove(overlay, { clientX: 480, clientY: 330 })

    fireEvent.click(screen.getByRole('button', { name: 'Cursor' }))
    fireEvent.pointerUp(overlay, { button: 0, clientX: 480, clientY: 330 })
    await waitFor(() =>
      expect(zoomButton).not.toHaveAttribute('aria-pressed', 'true'),
    )
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(candleWicks(context)).toEqual(initialCandles)
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('cancels an unfinished Zoom in preview when touch pinch begins', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const initialCandles = candleWicks(context)
    const zoomButton = screen.getByRole('button', { name: 'Zoom in' })
    fireEvent.click(zoomButton)

    fireEvent.pointerDown(overlay, {
      pointerId: 901,
      pointerType: 'touch',
      button: 0,
      clientX: 180,
      clientY: 180,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 901,
      pointerType: 'touch',
      clientX: 250,
      clientY: 240,
    })
    fireEvent.pointerDown(overlay, {
      pointerId: 902,
      pointerType: 'touch',
      button: 0,
      clientX: 270,
      clientY: 240,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 902,
      pointerType: 'touch',
      clientX: 470,
      clientY: 240,
    })
    await waitFor(() =>
      expect(candleWicks(context).length).toBeLessThan(initialCandles.length),
    )
    const afterPinch = candleWicks(context)
    fireEvent.pointerUp(overlay, {
      pointerId: 902,
      pointerType: 'touch',
      button: 0,
      clientX: 470,
      clientY: 240,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 901,
      pointerType: 'touch',
      button: 0,
      clientX: 250,
      clientY: 240,
    })
    expect(candleWicks(context)).toEqual(afterPinch)
    expect(zoomButton).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('opens Quick search by button or chart shortcut and returns focus', async () => {
    await mountChart(<TradingChart data={series(12)} />)
    const button = screen.getByRole('button', { name: 'Quick search' })
    await waitFor(() =>
      expect(button).not.toHaveAttribute('aria-disabled', 'true'),
    )

    fireEvent.click(button)
    let dialog = await screen.findByRole('dialog', { name: 'Quick search' })
    let input = within(dialog).getByRole('searchbox', {
      name: 'Search drawings, settings and functions',
    })
    expect(document.activeElement).toBe(input)
    fireEvent.keyDown(input, { key: 'k', ctrlKey: true })
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    fireEvent.keyDown(dialog, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(document.activeElement).toBe(button)

    const chart = screen.getByRole('img')
    fireEvent.keyDown(chart, { key: 'k', metaKey: true })
    dialog = await screen.findByRole('dialog', { name: 'Quick search' })
    input = within(dialog).getByRole('searchbox', {
      name: 'Search drawings, settings and functions',
    })
    expect(document.activeElement).toBe(input)
    fireEvent.keyDown(dialog, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(chart)
  })

  it('keeps Quick search local instead of querying Datafeed symbols', async () => {
    const searchSymbols = vi.fn(async () => [])
    const { feed: baseFeed } = createLayoutDatafeed(async (symbol) =>
      layoutSymbolInfo(symbol),
    )
    const feed = { ...baseFeed, searchSymbols }
    await mountChart(<TradingChart datafeed={feed} />)
    fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
    fireEvent.change(
      await screen.findByRole('searchbox', {
        name: 'Search drawings, settings and functions',
      }),
      { target: { value: 'ACME' } },
    )
    expect(screen.getByText('No matching commands.')).toBeInTheDocument()
    expect(searchSymbols).not.toHaveBeenCalled()
  })

  it('dispatches drawing, function and settings results', async () => {
    await mountChart(<TradingChart data={series(12)} />)
    const openSearch = () =>
      fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
    const searchInput = async () =>
      within(
        await screen.findByRole('dialog', { name: 'Quick search' }),
      ).getByRole('searchbox', {
        name: 'Search drawings, settings and functions',
      })

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'ray' } })
    fireEvent.click(await screen.findByRole('option', { name: 'Ray' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    const lineTools = screen.getByRole('button', { name: 'Trend line' })
    expect(lineTools).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(lineTools)
    expect(
      await screen.findByRole('menuitemradio', { name: 'Ray' }),
    ).toHaveAttribute('aria-checked', 'true')
    fireEvent.keyDown(
      screen.getByRole('menu', { name: 'Line drawing tools' }),
      {
        key: 'Escape',
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('tree', { name: 'Chart objects' }),
    ).toHaveTextContent('No drawing objects yet.')
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'fib' } })
    fireEvent.click(
      await screen.findByRole('option', { name: 'Fibonacci retracement' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('tree', { name: 'Chart objects' }),
    ).toHaveTextContent('No drawing objects yet.')
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'fib channel' } })
    fireEvent.click(
      await screen.findByRole('option', { name: 'Fibonacci Channel' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(
      screen.getByRole('button', { name: 'Fibonacci Channel' }),
    ).toHaveAttribute('aria-pressed', 'true')

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'gann' } })
    fireEvent.click(await screen.findByRole('option', { name: 'Gann Fan' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(screen.getByRole('button', { name: 'Gann Fan' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'gann box' } })
    fireEvent.click(await screen.findByRole('option', { name: 'Gann Box' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(
      screen.getByRole('button', { name: 'Geometric shapes' }),
    ).toHaveAttribute('aria-pressed', 'true')

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'fib arcs' } })
    fireEvent.click(
      await screen.findByRole('option', { name: 'Fibonacci Arcs' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(
      screen.getByRole('button', { name: 'Fibonacci Arcs' }),
    ).toHaveAttribute('aria-pressed', 'true')

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'fib circles' } })
    fireEvent.click(
      await screen.findByRole('option', { name: 'Fibonacci Circles' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(
      screen.getByRole('button', { name: 'Fibonacci Circles' }),
    ).toHaveAttribute('aria-pressed', 'true')

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'fib spiral' } })
    fireEvent.click(
      await screen.findByRole('option', { name: 'Fibonacci Spiral' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(
      screen.getByRole('button', { name: 'Fibonacci Spiral' }),
    ).toHaveAttribute('aria-pressed', 'true')

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'fib wedge' } })
    fireEvent.click(
      await screen.findByRole('option', { name: 'Fibonacci Wedge' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Quick search' })).toBeNull(),
    )
    expect(
      screen.getByRole('button', { name: 'Fibonacci Wedge' }),
    ).toHaveAttribute('aria-pressed', 'true')

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'Go to date' } })
    fireEvent.click(await screen.findByRole('option', { name: 'Go to date' }))
    expect(
      await screen.findByRole('dialog', { name: 'Go to date' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Go to date' }), {
      key: 'Escape',
    })

    openSearch()
    fireEvent.change(await searchInput(), { target: { value: 'Appearance' } })
    fireEvent.click(await screen.findByRole('option', { name: 'Appearance' }))
    const settings = await screen.findByRole('dialog', {
      name: 'Chart settings',
    })
    expect(
      within(settings).getByRole('tab', { name: 'Appearance' }),
    ).toHaveAttribute('aria-selected', 'true')
  })

  it('removes all drawings through Quick Search with one undo step', async () => {
    const { overlay } = await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Horizontal line' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 220, clientY: 110 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 220, clientY: 110 })

    fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
    const dialog = await screen.findByRole('dialog', { name: 'Quick search' })
    fireEvent.change(
      within(dialog).getByRole('searchbox', {
        name: 'Search drawings, settings and functions',
      }),
      { target: { value: 'Remove all drawings' } },
    )
    fireEvent.click(
      await screen.findByRole('option', { name: 'Remove all drawings' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Horizontal line/ }),
    ).toBeInTheDocument()
  })

  it('pans with one touch and pinches the visible bars around the midpoint', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(1000)} />,
    )
    const context = contexts.get(main)
    const initial = candleWicks(context)
    expect(initial.length).toBeGreaterThan(0)

    fireEvent.pointerDown(overlay, {
      pointerId: 101,
      pointerType: 'touch',
      button: 0,
      clientX: 400,
      clientY: 120,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 101,
      pointerType: 'touch',
      clientX: 350,
      clientY: 120,
    })
    await waitFor(() => expect(candleWicks(context)).not.toEqual(initial))
    fireEvent.pointerUp(overlay, {
      pointerId: 101,
      pointerType: 'touch',
      button: 0,
      clientX: 350,
      clientY: 120,
    })

    const beforePinch = candleWicks(context)
    fireEvent.pointerDown(overlay, {
      pointerId: 201,
      pointerType: 'touch',
      button: 0,
      clientX: 200,
      clientY: 120,
    })
    fireEvent.pointerDown(overlay, {
      pointerId: 202,
      pointerType: 'touch',
      button: 0,
      clientX: 400,
      clientY: 120,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 202,
      pointerType: 'touch',
      clientX: 520,
      clientY: 120,
    })
    await waitFor(() =>
      expect(candleWicks(context).length).toBeLessThan(beforePinch.length),
    )
    expect(screen.getByRole('img')).toHaveAccessibleName(/1000 bars/)
    fireEvent.pointerUp(overlay, {
      pointerId: 202,
      pointerType: 'touch',
      button: 0,
      clientX: 520,
      clientY: 120,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 201,
      pointerType: 'touch',
      button: 0,
      clientX: 200,
      clientY: 120,
    })
  })

  it('cancels a pending drawing preview when a pinch begins', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(80)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Trend line' }))
    fireEvent.pointerDown(overlay, {
      pointerId: 301,
      pointerType: 'touch',
      button: 0,
      clientX: 240,
      clientY: 120,
    })
    fireEvent.pointerDown(overlay, {
      pointerId: 302,
      pointerType: 'touch',
      button: 0,
      clientX: 340,
      clientY: 120,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 302,
      pointerType: 'touch',
      clientX: 420,
      clientY: 120,
    })
    fireEvent.pointerCancel(overlay, {
      pointerId: 302,
      pointerType: 'touch',
      clientX: 420,
      clientY: 120,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 301,
      pointerType: 'touch',
      button: 0,
      clientX: 240,
      clientY: 120,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('tree', { name: 'Chart objects' }),
    ).toHaveTextContent('No drawing objects yet.')
  })

  it('keeps a long-press crosshair until a touch tap exits tracking', async () => {
    const { container, overlay } = await mountChart(
      <TradingChart data={series(60)} />,
    )
    const chart = screen.getByRole('group', { name: 'DEMO chart' })
    const legend = container.querySelector('.tc-legend')
    fireEvent.pointerDown(overlay, {
      pointerId: 401,
      pointerType: 'touch',
      button: 0,
      clientX: 300,
      clientY: 120,
    })
    await act(
      () =>
        new Promise<void>((resolve) =>
          window.setTimeout(resolve, LONG_PRESS_DELAY_MS + 10),
        ),
    )
    expect(chart).toHaveAttribute('data-touch-tracking', 'true')
    expect(legend).toHaveAttribute('data-touch-tracking', 'true')
    fireEvent.pointerUp(overlay, {
      pointerId: 401,
      pointerType: 'touch',
      button: 0,
      clientX: 300,
      clientY: 120,
    })
    fireEvent.pointerLeave(overlay)
    expect(chart).toHaveAttribute('data-touch-tracking', 'true')
    expect(legend).toHaveAttribute('data-touch-tracking', 'true')

    fireEvent.pointerDown(overlay, {
      pointerId: 402,
      pointerType: 'touch',
      button: 0,
      clientX: 300,
      clientY: 120,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 402,
      pointerType: 'touch',
      button: 0,
      clientX: 300,
      clientY: 120,
    })
    expect(chart).not.toHaveAttribute('data-touch-tracking')
    expect(legend).not.toHaveAttribute('data-touch-tracking')
  })

  it('opens price and time menus after a touch long press', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(60)} />)
    const waitForLongPress = () =>
      act(
        () =>
          new Promise<void>((resolve) =>
            window.setTimeout(resolve, LONG_PRESS_DELAY_MS + 10),
          ),
      )
    fireEvent.pointerDown(overlay, {
      pointerId: 501,
      pointerType: 'touch',
      button: 0,
      clientX: PLOT_WIDTH - 20,
      clientY: 120,
    })
    await waitForLongPress()
    expect(
      screen.getByRole('menu', { name: 'Price scale' }),
    ).toBeInTheDocument()
    fireEvent.pointerUp(overlay, {
      pointerId: 501,
      pointerType: 'touch',
      button: 0,
      clientX: PLOT_WIDTH - 20,
      clientY: 120,
    })
    fireEvent.keyDown(screen.getByRole('menu', { name: 'Price scale' }), {
      key: 'Escape',
    })
    expect(screen.queryByRole('menu', { name: 'Price scale' })).toBeNull()

    fireEvent.pointerDown(overlay, {
      pointerId: 502,
      pointerType: 'touch',
      button: 0,
      clientX: 320,
      clientY: PLOT_HEIGHT - 12,
    })
    await waitForLongPress()
    expect(screen.getByRole('menu', { name: 'Time scale' })).toBeInTheDocument()
    fireEvent.pointerUp(overlay, {
      pointerId: 502,
      pointerType: 'touch',
      button: 0,
      clientX: 320,
      clientY: PLOT_HEIGHT - 12,
    })
    fireEvent.click(screen.getByRole('menuitem', { name: 'Go to date' }))
    expect(
      screen.getByRole('dialog', { name: 'Go to date' }),
    ).toBeInTheDocument()
  })

  it('opens the Time scale menu on right-click and keeps context zones separate', async () => {
    const { overlay } = await mountChart(<TradingChart />)
    const day = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    fireEvent.click(day)
    expect(day).toHaveAttribute('aria-pressed', 'true')
    const timeAxis = { clientX: 320, clientY: PLOT_HEIGHT - 12 }
    expect(fireEvent.contextMenu(overlay, timeAxis)).toBe(false)
    let menu = await screen.findByRole('menu', { name: 'Time scale' })
    expect(
      within(menu).getByRole('menuitem', { name: 'Go to date' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(menu, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('menu', { name: 'Time scale' })).toBeNull(),
    )
    expect(screen.getByRole('img')).toHaveFocus()
    expect(day).toHaveAttribute('aria-pressed', 'true')

    fireEvent.contextMenu(overlay, timeAxis)
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Reset chart view' }),
    )
    expect(day).not.toHaveAttribute('aria-pressed', 'true')
    fireEvent.contextMenu(overlay, timeAxis)
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Go to date' }))
    expect(
      await screen.findByRole('dialog', { name: 'Go to date' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Go to date' }), {
      key: 'Escape',
    })

    expect(
      fireEvent.contextMenu(overlay, {
        clientX: PLOT_WIDTH - 10,
        clientY: 120,
      }),
    ).toBe(false)
    expect(
      screen
        .getAllByRole('menu')
        .map((menu) => menu.getAttribute('aria-label')),
    ).toEqual(['Price scale'])
    expect(screen.queryByRole('menu', { name: 'Time scale' })).toBeNull()
    fireEvent.keyDown(screen.getByRole('menu', { name: 'Price scale' }), {
      key: 'Escape',
    })
    fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })
    expect(
      await screen.findByRole('menu', { name: 'Chart context menu' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('menu', { name: 'Time scale' })).toBeNull()
  })

  it('shows on-demand time-axis navigation and applies zoom', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(1000)} />,
    )
    const context = contexts.get(main)
    const before = candleWicks(context)
    fireEvent.pointerDown(overlay, {
      pointerId: 551,
      pointerType: 'touch',
      button: 0,
      clientX: 320,
      clientY: PLOT_HEIGHT - 12,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 551,
      pointerType: 'touch',
      button: 0,
      clientX: 320,
      clientY: PLOT_HEIGHT - 12,
    })
    const navigation = screen.getByRole('toolbar', {
      name: 'Touch chart navigation',
    })
    expect(navigation).toBeInTheDocument()
    fireEvent.click(within(navigation).getByRole('button', { name: 'Zoom in' }))
    await waitFor(() =>
      expect(candleWicks(context).length).toBeLessThan(before.length),
    )
    expect(
      screen.queryByRole('toolbar', { name: 'Touch chart navigation' }),
    ).toBeNull()
  })

  it('opens the indicator picker with the forty-three implemented studies', async () => {
    await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    const dialog = screen.getByRole('dialog', { name: 'Indicators' })
    expect(
      within(dialog).getByRole('button', { name: 'Moving Average, Overlay' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Price Volume Trend, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Exponential Moving Average, Overlay',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Hull Moving Average, Overlay',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: "Kaufman's Adaptive Moving Average, Overlay",
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Volume Weighted Moving Average, Overlay',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Relative Strength Index, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'True Strength Index, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Chande Momentum Oscillator, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Choppiness Index, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Bollinger %B, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Bollinger Bandwidth, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Ichimoku Cloud, Overlay',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Volume Profile, Visible Range, Overlay',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Ultimate Oscillator, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'MACD, Separate pane' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Percentage Price Oscillator, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'TRIX, Separate pane' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Awesome Oscillator, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'VWAP, Overlay' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Pivot Points Standard, Overlay',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Stochastic RSI, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Chaikin Oscillator, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Chaikin Volatility, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Chaikin Money Flow, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Bollinger Bands, Overlay' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Ichimoku Cloud, Overlay' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Keltner Channels, Overlay' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Donchian Channels, Overlay',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Supertrend, Overlay' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Williams %R, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Aroon Indicator, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Accumulation/Distribution Line, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: "Elder's Force Index, Separate pane",
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Volume, Separate pane' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Stochastic Oscillator, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Average True Range, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Average Directional Index, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Vortex Indicator, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Commodity Channel Index, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Rate of Change, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Money Flow Index, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'On-Balance Volume, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Parabolic SAR, Overlay',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('searchbox', { name: 'Search indicators' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
  })

  it('recalculates Volume Profile after pan and data replacement in transformed styles', async () => {
    const profileBars: Bar[] = series(1400).map((bar, index) => {
      const broadRange = index >= 1390
      const centre = broadRange ? 150 : 100
      return {
        ...bar,
        open: centre,
        high: broadRange ? 200 : centre,
        low: broadRange ? 100 : centre,
        close: centre,
        volume: 10,
      }
    })
    const onVisibleTimeRangeChange = vi.fn()
    const onIntervalChange = vi.fn()
    const defaultIndicators = [
      {
        instanceId: 'vpvr-visible-range',
        definitionId: 'volumeProfileVisibleRange',
        inputs: { rows: 24, valueAreaPercent: 70 },
      },
    ]
    const { main, overlay, rerender } = await mountChart(
      <TradingChart
        data={profileBars}
        defaultChartStyle="heikinAshi"
        defaultIndicators={defaultIndicators}
        interval="1h"
        onIntervalChange={onIntervalChange}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
      />,
    )
    const getProfileFillCount = () =>
      lastFrame(contexts.get(main)).filter(
        (call) =>
          call.op === 'fillRect' &&
          (call.style.fillStyle === lightTheme.volumeUpColor ||
            call.style.fillStyle === lightTheme.volumeDownColor) &&
          Number(call.args[0]) >= PLOT_WIDTH * 0.6 &&
          Number(call.args[1]) < PLOT_HEIGHT * 0.75 &&
          Number(call.args[3]) < 30,
      ).length
    await waitFor(() => expect(getProfileFillCount()).toBeGreaterThan(10))
    expect(onVisibleTimeRangeChange).not.toHaveBeenCalled()

    await act(async () => {
      dragPlot(overlay, [0, 250], [650, 250])
      dragPlot(overlay, [0, 250], [650, 250])
    })
    await waitFor(() => expect(onVisibleTimeRangeChange).toHaveBeenCalled())
    expect(onVisibleTimeRangeChange.mock.lastCall?.[0].from).toBeLessThan(
      profileBars[700]!.time,
    )
    await waitFor(() => expect(getProfileFillCount()).toBeLessThan(10))

    const replacementBars: Bar[] = series(1400).map((bar, index) => ({
      ...bar,
      time: END - (1399 - index) * 4 * HOUR,
      open: 150,
      high: 200,
      low: 100,
      close: 150,
      volume: 10,
    }))
    rerender(
      <TradingChart
        data={replacementBars}
        defaultChartStyle="heikinAshi"
        defaultIndicators={defaultIndicators}
        interval="4h"
        onIntervalChange={onIntervalChange}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
      />,
    )
    await waitFor(() => expect(getProfileFillCount()).toBeGreaterThan(10))
  })

  it('adds and restores Volume Profile settings from Quick Search and layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const chartData = series(80).map((bar, index) => ({
      ...bar,
      open: 100 + index,
      high: 103 + index,
      low: 98 + index,
      close: 101 + index,
      volume: 100 + index,
    }))
    await mountChart(<TradingChart data={chartData} layoutStorage={storage} />)
    fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
    const quickSearch = await screen.findByRole('searchbox', {
      name: 'Search drawings, settings and functions',
    })
    fireEvent.change(quickSearch, { target: { value: 'Indicators' } })
    fireEvent.click(await screen.findByRole('option', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Volume Profile, Visible Range, Overlay',
      }),
    )
    await screen.findByRole('group', {
      name: 'Volume Profile, Visible Range values',
    })
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Volume Profile, Visible Range',
      }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Rows' })).toHaveValue(24)
    expect(
      screen.getByRole('spinbutton', { name: 'Value Area (%)' }),
    ).toHaveValue(70)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Rows' }), {
      target: { value: '12' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Value Area (%)' }),
      {
        target: { value: '80' },
      },
    )
    fireEvent.keyDown(
      screen.getByRole('dialog', {
        name: 'Volume Profile, Visible Range settings',
      }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Volume Profile, Visible Range settings',
        }),
      ).toBeNull(),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Volume Profile layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'volumeProfileVisibleRange',
        inputs: { rows: 12, valueAreaPercent: 80 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove Volume Profile, Visible Range',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', {
          name: 'Volume Profile, Visible Range values',
        }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Volume Profile layout',
      }),
    )
    await screen.findByRole('group', {
      name: 'Volume Profile, Visible Range values',
    })
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Volume Profile, Visible Range',
      }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Rows' })).toHaveValue(12)
    expect(
      screen.getByRole('spinbutton', { name: 'Value Area (%)' }),
    ).toHaveValue(80)
  })

  it('places a fixed-range Volume Profile with two distinct bar clicks', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Prediction and measurement tools',
      }),
    )
    const menu = await screen.findByRole('menu', {
      name: 'Prediction and measurement tools',
    })
    fireEvent.click(
      within(menu).getByRole('menuitemradio', {
        name: 'Fixed Range Volume Profile',
      }),
    )
    const candles = candleWicks(contexts.get(main))
    const firstX = candles[1]! + 0.5
    fireEvent.pointerMove(overlay, { clientX: firstX, clientY: 180 })
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: firstX,
      clientY: 180,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: firstX,
      clientY: 180,
    })
    expect(
      screen.getByRole('button', {
        name: 'Prediction and measurement tools',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    fireEvent.pointerMove(overlay, { clientX: firstX, clientY: 200 })
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: firstX,
      clientY: 200,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: firstX,
      clientY: 200,
    })
    expect(
      screen.queryByRole('group', {
        name: 'Fixed Range Volume Profile 1',
      }),
    ).toBeNull()
    fireEvent.pointerMove(overlay, {
      clientX: candles[8]! + 0.5,
      clientY: 220,
    })
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: candles[8]! + 0.5,
      clientY: 220,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: candles[8]! + 0.5,
      clientY: 220,
    })
    fireEvent.pointerMove(overlay, {
      clientX: candles[14]! + 0.5,
      clientY: 240,
    })
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: candles[14]! + 0.5,
      clientY: 240,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: candles[14]! + 0.5,
      clientY: 240,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      screen.getByRole('treeitem', {
        name: 'Fixed Range Volume Profile 1',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      lastFrame(contexts.get(main)).some(
        (call) =>
          call.op === 'fillRect' &&
          call.style.fillStyle === lightTheme.volumeUpColor,
      ),
    ).toBe(true)
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Fixed profile layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([])
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'fixedRangeVolumeProfile',
        anchors: expect.arrayContaining([
          expect.objectContaining({ time: series(80)[8]!.time }),
          expect.objectContaining({ time: series(80)[14]!.time }),
        ]),
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Redo' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: 'Fixed Range Volume Profile 1',
      }),
    ).toBeInTheDocument()
  })

  it('adds Ichimoku Cloud from Quick Search, edits its periods and saves layout inputs', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const chartData = series(80).map((bar, index) => ({
      ...bar,
      open: 100 + index,
      high: 103 + index,
      low: 98 + index,
      close: 101 + index,
    }))
    const { main } = await mountChart(
      <TradingChart data={chartData} layoutStorage={storage} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
    const quickSearch = await screen.findByRole('searchbox', {
      name: 'Search drawings, settings and functions',
    })
    fireEvent.change(quickSearch, { target: { value: 'Indicators' } })
    fireEvent.click(await screen.findByRole('option', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Ichimoku Cloud, Overlay' }),
    )
    const values = await screen.findByRole('group', {
      name: 'Ichimoku Cloud values',
    })
    expect(values).toHaveTextContent('Ichimoku')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Ichimoku Cloud' }),
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Conversion length' }),
    ).toHaveValue(9)
    expect(screen.getByRole('spinbutton', { name: 'Base length' })).toHaveValue(
      26,
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Span B length' }),
    ).toHaveValue(52)
    expect(
      screen.getByRole('spinbutton', { name: 'Displacement' }),
    ).toHaveValue(26)
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Conversion length' }),
      {
        target: { value: '5' },
      },
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Base length' }), {
      target: { value: '10' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Span B length' }),
      {
        target: { value: '20' },
      },
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Displacement' }), {
      target: { value: '8' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Ichimoku Cloud settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Ichimoku Cloud settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(contexts.get(main)).some(
          (call) =>
            call.op === 'fill' &&
            call.style.fillStyle === lightTheme.upFillColor,
        ),
      ).toBe(true),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Ichimoku layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'ichimokuCloud',
        inputs: {
          conversionLength: 5,
          baseLength: 10,
          spanBLength: 20,
          displacement: 8,
        },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Ichimoku Cloud' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Ichimoku Cloud values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Ichimoku layout',
      }),
    )
    await screen.findByRole('group', { name: 'Ichimoku Cloud values' })
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Ichimoku Cloud' }),
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Conversion length' }),
    ).toHaveValue(5)
    expect(screen.getByRole('spinbutton', { name: 'Base length' })).toHaveValue(
      10,
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Span B length' }),
    ).toHaveValue(20)
    expect(
      screen.getByRole('spinbutton', { name: 'Displacement' }),
    ).toHaveValue(8)
  })

  it('adds Price Volume Trend and restores its signed pane from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Price Volume Trend, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Price Volume Trend values',
    })
    expect(values).toHaveTextContent('PVT')
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 1000,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'PVT layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({ definitionId: 'priceVolumeTrend', inputs: {} }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Price Volume Trend' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Price Volume Trend values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout PVT layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Price Volume Trend values' })
  })

  it('adds a searchable built-in indicator and draws its overlay', async () => {
    const { main } = await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    const input = screen.getByRole('searchbox', { name: 'Search indicators' })
    fireEvent.change(input, { target: { value: 'Moving Average' } })
    fireEvent.click(
      screen.getByRole('button', { name: 'Moving Average, Overlay' }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() =>
      expect(
        lastFrame(contexts.get(main)).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
  })

  it('adds Volume Weighted Moving Average and restores its settings from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Volume Weighted Moving Average, Overlay',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Volume Weighted Moving Average values',
    })
    expect(values).toHaveTextContent('VWMA')
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Volume Weighted Moving Average',
      }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(20)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', {
        name: 'Volume Weighted Moving Average settings',
      }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Volume Weighted Moving Average settings',
        }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#26a69a',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 110,
            low: 90,
            close: 105,
            volume: 100000,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'VWMA layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'vwma',
        inputs: { period: 5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove Volume Weighted Moving Average',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', {
          name: 'Volume Weighted Moving Average values',
        }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout VWMA layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', {
      name: 'Volume Weighted Moving Average values',
    })
  })

  it('adds Volume as a separate histogram and preserves price-pane volume bars', async () => {
    const volumeBars: Bar[] = [
      { time: END, open: 10, high: 13, low: 9, close: 12, volume: 10 },
      {
        time: END + 60_000,
        open: 12,
        high: 13,
        low: 8,
        close: 9,
        volume: 20,
      },
      {
        time: END + 120_000,
        open: 10,
        high: 13,
        low: 9,
        close: 10,
        volume: 30,
      },
    ]
    const { main, rerender } = await mountChart(
      <TradingChart data={volumeBars} />,
    )
    const context = contexts.get(main)
    const priceVolumeColumns = () =>
      lastFrame(context).filter(
        (call) =>
          call.op === 'fillRect' &&
          [lightTheme.volumeUpColor, lightTheme.volumeDownColor].includes(
            String(call.style.fillStyle),
          ),
      )

    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Volume, Separate pane' }),
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Volume values' }),
      ).toBeInTheDocument(),
    )
    expect(priceVolumeColumns()).toHaveLength(3)
    const previousValues = screen.getByRole('group', {
      name: 'Volume values',
    }).textContent
    rerender(
      <TradingChart
        data={[
          ...volumeBars,
          {
            time: END + 180_000,
            open: 10,
            high: 14,
            low: 9,
            close: 13,
            volume: 200,
          },
        ]}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Volume values' }).textContent,
      ).not.toBe(previousValues),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Remove Volume' }))
    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'Volume values' })).toBeNull(),
    )
    expect(priceVolumeColumns().length).toBeGreaterThan(0)
  })

  it('adds and configures Stochastic Oscillator in a separate pane', async () => {
    const { main, rerender } = await mountChart(
      <TradingChart data={series(60)} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Stochastic Oscillator, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Stochastic Oscillator values',
    })
    expect(values).toHaveTextContent('%K')
    expect(values).toHaveTextContent('%D')
    const stochasticLines = () =>
      lastFrame(context).filter(
        (call) =>
          call.op === 'stroke' &&
          ['#2962ff', '#ff6d00'].includes(String(call.style.strokeStyle)),
      )
    await waitFor(() =>
      expect(stochasticLines().length).toBeGreaterThanOrEqual(2),
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Stochastic Oscillator',
      }),
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Lookback' }), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: '%K smoothing' }), {
      target: { value: '2' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: '%D smoothing' }), {
      target: { value: '2' },
    })
    expect(screen.getByRole('spinbutton', { name: 'Lookback' })).toHaveValue(5)
    expect(
      screen.getByRole('spinbutton', { name: '%K smoothing' }),
    ).toHaveValue(2)
    expect(
      screen.getByRole('spinbutton', { name: '%D smoothing' }),
    ).toHaveValue(2)
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Stochastic Oscillator settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Stochastic Oscillator settings',
        }),
      ).toBeNull(),
    )
    const beforeAppend = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(60),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 115,
            volume: 5,
          },
        ]}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Stochastic Oscillator values' })
          .textContent,
      ).not.toBe(beforeAppend),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Stochastic Oscillator' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Stochastic Oscillator values' }),
      ).toBeNull(),
    )
  })

  it('adds and configures Average True Range in a separate pane', async () => {
    const { main, rerender } = await mountChart(
      <TradingChart data={series(30)} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Average True Range, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Average True Range values',
    })
    expect(values).toHaveTextContent('ATR')
    expect(values).toHaveTextContent('2.00')
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#ff6d00',
        ),
      ).toBe(true),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Average True Range' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(14)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(5)
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Average True Range settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Average True Range settings' }),
      ).toBeNull(),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 115,
            volume: 5,
          },
        ]}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Average True Range values' })
          .textContent,
      ).not.toBe(before),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Average True Range' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Average True Range values' }),
      ).toBeNull(),
    )
  })

  it('adds On-Balance Volume (OBV) and updates cumulative volume from close direction', async () => {
    const { rerender } = await mountChart(<TradingChart data={series(30)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'On-Balance Volume, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'On-Balance Volume values',
    })
    expect(values).toHaveTextContent('OBV')
    expect(values).toHaveTextContent('0.00')
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 110,
            close: 115,
            volume: 5,
          },
        ]}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'On-Balance Volume values' }),
      ).toHaveTextContent('5.00'),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove On-Balance Volume' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'On-Balance Volume values' }),
      ).toBeNull(),
    )
  })

  it('saves and restores On-Balance Volume through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(30)} layoutStorage={storage} />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'On-Balance Volume, Separate pane',
      }),
    )
    await screen.findByRole('group', { name: 'On-Balance Volume values' })
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'OBV layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({ definitionId: 'obv', inputs: {} }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove On-Balance Volume' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'On-Balance Volume values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout OBV layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'On-Balance Volume values' }),
    ).toBeInTheDocument()
  })

  it('adds Supertrend, edits ATR inputs and restores its overlay from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Supertrend, Overlay' }),
    )
    const values = await screen.findByRole('group', {
      name: 'Supertrend values',
    })
    expect(values).toHaveTextContent('Supertrend')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Supertrend' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'ATR length' })).toHaveValue(
      10,
    )
    expect(screen.getByRole('spinbutton', { name: 'Multiplier' })).toHaveValue(
      3,
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'ATR length' }), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Multiplier' }), {
      target: { value: '2' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Supertrend settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Supertrend settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#089981',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 115,
            low: 90,
            close: 92,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Supertrend layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'supertrend',
        inputs: { period: 5, multiplier: 2 },
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Remove Supertrend' }))
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Supertrend values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Supertrend layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'Supertrend values' }),
    ).toBeInTheDocument()
  })

  it('adds Bollinger Bandwidth, edits its inputs and restores from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(35)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Bollinger Bandwidth, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Bollinger Bandwidth values',
    })
    expect(values).toHaveTextContent('BBW')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Bollinger Bandwidth' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(20)
    expect(screen.getByRole('spinbutton', { name: 'Deviation' })).toHaveValue(2)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Deviation' }), {
      target: { value: '0.5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Bollinger Bandwidth settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Bollinger Bandwidth settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(35),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Bandwidth layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'bollingerBandwidth',
        inputs: { period: 5, deviation: 0.5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Bollinger Bandwidth' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Bollinger Bandwidth values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Bandwidth layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Bollinger Bandwidth values' })
  })

  it('adds Bollinger Bandwidth, edits inputs and restores its layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(35)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Bollinger Bandwidth, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Bollinger Bandwidth values',
    })
    expect(values).toHaveTextContent('BBW')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Bollinger Bandwidth' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(20)
    expect(screen.getByRole('spinbutton', { name: 'Deviation' })).toHaveValue(2)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Deviation' }), {
      target: { value: '0.5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Bollinger Bandwidth settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Bollinger Bandwidth settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(35),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Bandwidth layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'bollingerBandwidth',
        inputs: { period: 5, deviation: 0.5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Bollinger Bandwidth' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Bollinger Bandwidth values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Bandwidth layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Bollinger Bandwidth values' })
  })

  it('adds Bollinger %B, edits its inputs and restores from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(35)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Bollinger %B, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Bollinger %B values',
    })
    expect(values).toHaveTextContent('%B')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Bollinger %B' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(20)
    expect(screen.getByRole('spinbutton', { name: 'Deviation' })).toHaveValue(2)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Deviation' }), {
      target: { value: '0.5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Bollinger %B settings' }),
      {
        key: 'Escape',
      },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Bollinger %B settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(35),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: '%B layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'bollingerPercentB',
        inputs: { period: 5, deviation: 0.5 },
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Remove Bollinger %B' }))
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Bollinger %B values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout %B layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Bollinger %B values' })
  })

  it('adds Choppiness Index, edits its period and restores from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(35)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Choppiness Index, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Choppiness Index values',
    })
    expect(values).toHaveTextContent('CHOP')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Choppiness Index' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(14)
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveAttribute(
      'min',
      '2',
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Choppiness Index settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Choppiness Index settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(35),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'CHOP layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'choppinessIndex',
        inputs: { period: 5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Choppiness Index' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Choppiness Index values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout CHOP layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Choppiness Index values' })
  })

  it('adds Chaikin Volatility and restores both lengths from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(45)} layoutStorage={storage} />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Chaikin Volatility, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Chaikin Volatility values',
    })
    expect(values).toHaveTextContent('Chaikin Vol')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Chaikin Volatility' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(10)
    expect(screen.getByRole('spinbutton', { name: 'ROC length' })).toHaveValue(
      10,
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'ROC length' }), {
      target: { value: '3' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Chaikin Volatility settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chaikin Volatility settings' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Chaikin Volatility layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'chaikinVolatility',
        inputs: { length: 5, rocLength: 3 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Chaikin Volatility' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Chaikin Volatility values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Chaikin Volatility layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Chaikin Volatility values' })
  })

  it('adds Chande Momentum Oscillator and restores its period from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(35)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Chande Momentum Oscillator, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Chande Momentum Oscillator values',
    })
    expect(values).toHaveTextContent('CMO')
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Chande Momentum Oscillator',
      }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(14)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '3' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', {
        name: 'Chande Momentum Oscillator settings',
      }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Chande Momentum Oscillator settings',
        }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(35),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'CMO layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'chandeMomentumOscillator',
        inputs: { period: 3 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Chande Momentum Oscillator' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', {
          name: 'Chande Momentum Oscillator values',
        }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout CMO layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', {
      name: 'Chande Momentum Oscillator values',
    })
  })

  it('adds Ultimate Oscillator, edits periods and restores from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(45)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Ultimate Oscillator, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Ultimate Oscillator values',
    })
    expect(values).toHaveTextContent('UO')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Ultimate Oscillator' }),
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Short length' }),
    ).toHaveValue(7)
    expect(
      screen.getByRole('spinbutton', { name: 'Medium length' }),
    ).toHaveValue(14)
    expect(screen.getByRole('spinbutton', { name: 'Long length' })).toHaveValue(
      28,
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Short length' }), {
      target: { value: '2' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Medium length' }),
      {
        target: { value: '3' },
      },
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Long length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Ultimate Oscillator settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Ultimate Oscillator settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(45),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'UO layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'ultimateOscillator',
        inputs: { shortPeriod: 2, mediumPeriod: 3, longPeriod: 5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Ultimate Oscillator' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Ultimate Oscillator values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout UO layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Ultimate Oscillator values' })
  })

  it('adds True Strength Index and restores its smoothing settings from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(45)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'True Strength Index, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'True Strength Index values',
    })
    expect(values).toHaveTextContent('TSI')
    expect(values).toHaveTextContent('Signal')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for True Strength Index' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Long length' })).toHaveValue(
      25,
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Short length' }),
    ).toHaveValue(13)
    expect(
      screen.getByRole('spinbutton', { name: 'Signal length' }),
    ).toHaveValue(7)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Long length' }), {
      target: { value: '2' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Short length' }), {
      target: { value: '2' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Signal length' }),
      {
        target: { value: '2' },
      },
    )
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'True Strength Index settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'True Strength Index settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(45),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'TSI layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'trueStrengthIndex',
        inputs: { long: 2, short: 2, signal: 2 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove True Strength Index' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'True Strength Index values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout TSI layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'True Strength Index values' })
  })

  it('adds Average Directional Index and restores its pane settings from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(45)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Average Directional Index, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Average Directional Index values',
    })
    expect(values).toHaveTextContent('ADX')
    expect(values).toHaveTextContent('+DI')
    expect(values).toHaveTextContent('−DI')
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Average Directional Index',
      }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(14)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '3' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', {
        name: 'Average Directional Index settings',
      }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Average Directional Index settings',
        }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#089981',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(45),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'ADX layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'averageDirectionalIndex',
        inputs: { period: 3 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Average Directional Index' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', {
          name: 'Average Directional Index values',
        }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout ADX layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', {
      name: 'Average Directional Index values',
    })
  })

  it('adds Price Volume Trend, updates it from revised bars and restores layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Price Volume Trend, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Price Volume Trend values',
    })
    expect(values).toHaveTextContent('PVT')
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 1000,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'PVT layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({ definitionId: 'priceVolumeTrend', inputs: {} }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Price Volume Trend' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Price Volume Trend values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout PVT layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Price Volume Trend values' })
  })

  it('starts Bar Replay at a clicked bar, steps, exits and restores all data', async () => {
    const replayData = series(40).map((bar, index) => ({
      ...bar,
      open: 100 + index,
      high: 101 + index,
      low: 99 + index,
      close: 100 + index,
    }))
    const { overlay, container, rerender } = await mountChart(
      <TradingChart
        data={replayData}
        defaultIndicators={[
          {
            instanceId: 'replay-sma',
            definitionId: 'sma',
            inputs: { period: 3 },
          },
        ]}
      />,
    )
    const stage = container.querySelector<HTMLElement>('.tc-chart__stage')!
    const replayCount = () => {
      const label = stage.getAttribute('aria-label') ?? ''
      return Number(/chart with (\d+) bars/.exec(label)?.[1])
    }
    expect(replayCount()).toBe(40)
    const smaValues = screen.getByRole('group', {
      name: 'Moving Average values',
    })
    const fullSmaValue = smaValues.textContent
    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    expect(screen.getByText('Click a bar to start replay')).toBeInTheDocument()
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    await waitFor(() => expect(replayCount()).toBeLessThan(40))
    const startedAt = replayCount()
    expect(smaValues.textContent).not.toBe(fullSmaValue)
    expect(screen.getByLabelText('Replay position')).toHaveTextContent(
      `${startedAt}/${40}`,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Step one bar' }))
    await waitFor(() => expect(replayCount()).toBe(startedAt + 1))
    fireEvent.click(screen.getByRole('button', { name: 'Exit replay' }))
    await waitFor(() => expect(replayCount()).toBe(40))
    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    await waitFor(() => expect(replayCount()).toBeLessThan(40))
    rerender(
      <TradingChart
        symbol="ALT"
        data={replayData}
        defaultIndicators={[
          {
            instanceId: 'replay-sma',
            definitionId: 'sma',
            inputs: { period: 3 },
          },
        ]}
      />,
    )
    await waitFor(() =>
      expect(stage.getAttribute('aria-label')).toContain('ALT'),
    )
    await waitFor(() => expect(replayCount()).toBe(40))
    expect(screen.queryByLabelText('Replay position')).toBeNull()
  })

  it('advances once per second, pauses and stops at the final loaded bar', async () => {
    const { overlay, container } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const stage = container.querySelector<HTMLElement>('.tc-chart__stage')!
    const replayCount = () =>
      Number(
        /chart with (\d+) bars/.exec(
          stage.getAttribute('aria-label') ?? '',
        )?.[1],
      )
    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    await waitFor(() => expect(replayCount()).toBeLessThan(40))
    vi.useFakeTimers()
    const initial = replayCount()
    fireEvent.click(screen.getByRole('button', { name: 'Play replay' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(replayCount()).toBe(initial + 1)
    fireEvent.click(screen.getByRole('button', { name: 'Pause replay' }))
    const paused = replayCount()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(replayCount()).toBe(paused)
    for (let step = 0; replayCount() < 39 && step < 40; step++)
      fireEvent.click(screen.getByRole('button', { name: 'Step one bar' }))
    expect(replayCount()).toBe(39)
    fireEvent.click(screen.getByRole('button', { name: 'Play replay' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(replayCount()).toBe(40)
    expect(screen.getByRole('button', { name: 'Play replay' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('steps Bar Replay with focused arrow keys and ignores keys during selection', async () => {
    const { overlay, container } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const stage = container.querySelector<HTMLElement>('.tc-chart__stage')!
    const replayCount = () =>
      Number(
        /chart with (\d+) bars/.exec(
          stage.getAttribute('aria-label') ?? '',
        )?.[1],
      )

    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    stage.focus()
    fireEvent.keyDown(stage, { key: 'ArrowRight' })
    expect(screen.getByText('Click a bar to start replay')).toBeInTheDocument()
    expect(screen.queryByLabelText('Replay position')).toBeNull()

    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    await waitFor(() => expect(replayCount()).toBeLessThan(40))
    await screen.findByLabelText('Replay position')
    const replayStage =
      container.querySelector<HTMLElement>('.tc-chart__stage')!
    replayStage.focus()
    expect(document.activeElement).toBe(replayStage)
    const start = replayCount()

    expect(fireEvent.keyDown(replayStage, { key: 'ArrowRight' })).toBe(false)
    await waitFor(() => expect(replayCount()).toBe(start + 1))
    fireEvent.keyDown(replayStage, { key: 'ArrowLeft' })
    await waitFor(() => expect(replayCount()).toBe(start))

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Play replay' }))
    const playingStart = replayCount()
    fireEvent.keyDown(replayStage, { key: 'ArrowRight' })
    expect(replayCount()).toBe(playingStart + 1)
    expect(
      screen.getByRole('button', { name: 'Play replay' }),
    ).toBeInTheDocument()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(replayCount()).toBe(playingStart + 1)
    vi.useRealTimers()

    for (let step = 0; replayCount() > 1 && step < 40; step++)
      fireEvent.keyDown(replayStage, { key: 'ArrowLeft' })
    expect(replayCount()).toBe(1)
    fireEvent.keyDown(replayStage, { key: 'ArrowLeft' })
    expect(replayCount()).toBe(1)
    for (let step = 0; replayCount() < 40 && step < 40; step++)
      fireEvent.keyDown(replayStage, { key: 'ArrowRight' })
    expect(replayCount()).toBe(40)
    fireEvent.keyDown(replayStage, { key: 'ArrowRight' })
    expect(replayCount()).toBe(40)

    fireEvent.click(screen.getByRole('button', { name: 'Exit replay' }))
  })

  it('applies replay speed changes to the next step and keeps single-step exact', async () => {
    const { overlay, container } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const stage = container.querySelector<HTMLElement>('.tc-chart__stage')!
    const replayCount = () =>
      Number(
        /chart with (\d+) bars/.exec(
          stage.getAttribute('aria-label') ?? '',
        )?.[1],
      )
    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 200,
    })
    await waitFor(() => expect(replayCount()).toBeLessThan(40))
    vi.useFakeTimers()
    const speed = screen.getByRole('combobox', { name: 'Replay speed' })
    expect(speed).toHaveValue('1')
    fireEvent.change(speed, { target: { value: '2' } })
    const start = replayCount()
    fireEvent.click(screen.getByRole('button', { name: 'Play replay' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(499)
    })
    expect(replayCount()).toBe(start)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(replayCount()).toBe(start + 1)

    fireEvent.change(speed, { target: { value: '0.5' } })
    const halfSpeedStart = replayCount()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1999)
    })
    expect(replayCount()).toBe(halfSpeedStart)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(replayCount()).toBe(halfSpeedStart + 1)

    fireEvent.click(screen.getByRole('button', { name: 'Pause replay' }))
    const paused = replayCount()
    fireEvent.change(speed, { target: { value: '8' } })
    fireEvent.click(screen.getByRole('button', { name: 'Step one bar' }))
    expect(replayCount()).toBe(paused + 1)
    expect(speed).toHaveValue('8')
  })

  it('adds Stochastic RSI, edits all lengths and restores them from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(40)} layoutStorage={storage} />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Stochastic RSI, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Stochastic RSI values',
    })
    expect(values).toHaveTextContent('50.00')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Stochastic RSI' }),
    )
    const settings = screen.getByRole('dialog', {
      name: 'Stochastic RSI settings',
    })
    const defaults = [
      ['RSI length', 14],
      ['Stochastic length', 14],
      ['%K smoothing', 3],
      ['%D smoothing', 3],
    ] as const
    for (const [name, value] of defaults)
      expect(within(settings).getByRole('spinbutton', { name })).toHaveValue(
        value,
      )
    const changed = [
      ['RSI length', '2'],
      ['Stochastic length', '2'],
      ['%K smoothing', '1'],
      ['%D smoothing', '1'],
    ] as const
    for (const [name, value] of changed)
      fireEvent.change(within(settings).getByRole('spinbutton', { name }), {
        target: { value },
      })
    fireEvent.keyDown(settings, { key: 'Escape' })
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Stochastic RSI settings' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Stoch RSI layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'stochasticRsi',
        inputs: { rsiLength: 2, stochLength: 2, kSmoothing: 1, dSmoothing: 1 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Stochastic RSI' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Stochastic RSI values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Stoch RSI layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Stochastic RSI values' })
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Stochastic RSI' }),
    )
    const restored = screen.getByRole('dialog', {
      name: 'Stochastic RSI settings',
    })
    for (const [name, value] of changed)
      expect(within(restored).getByRole('spinbutton', { name })).toHaveValue(
        Number(value),
      )
    fireEvent.keyDown(restored, { key: 'Escape' })
  })

  it('adds and restores Pivot Points Standard as a price overlay', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const source = [
      ['2026-01-05T14:30:00Z', 10, 14, 8, 12],
      ['2026-01-05T19:00:00Z', 12, 18, 5, 16],
      ['2026-01-06T14:30:00Z', 14, 20, 12, 14],
      ['2026-01-06T15:00:00Z', 14, 16, 13, 15],
    ].map(([time, open, high, low, close]) => ({
      time: Date.parse(String(time)),
      open: Number(open),
      high: Number(high),
      low: Number(low),
      close: Number(close),
      volume: 1,
    }))
    await mountChart(
      <TradingChart
        data={source}
        layoutStorage={storage}
        defaultIndicators={[
          {
            instanceId: 'pivot-points',
            definitionId: 'pivotPointsStandard',
            inputs: {},
          },
        ]}
      />,
    )
    const values = await screen.findByRole('group', {
      name: 'Pivot Points Standard values',
    })
    expect(values).toHaveTextContent('13.00')
    expect(values).toHaveTextContent('34.00')
    expect(screen.getByRole('img')).toHaveAccessibleName(/4 bars/)
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Pivot Points layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'pivotPointsStandard',
        inputs: {},
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Pivot Points Standard' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Pivot Points Standard values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Pivot Points layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', {
        name: 'Pivot Points Standard values',
      }),
    ).toHaveTextContent('13.00')
  })

  it('renders VWAP as a price overlay with the resolved exchange timezone context', async () => {
    const calculation = vi.fn<IndicatorDefinition['calculate']>(
      (source, _inputs, context) =>
        source.map((bar) => ({
          time: bar.time,
          values: { probe: context?.timeZone === 'America/New_York' ? 1 : 0 },
        })),
    )
    const timezoneProbe: IndicatorDefinition = {
      id: 'timezoneProbe',
      name: 'Timezone probe',
      shortName: 'TZ',
      pane: 'overlay',
      inputs: [],
      plots: [{ id: 'probe', name: 'Probe', type: 'line', color: '#123456' }],
      calculate: calculation,
    }
    const { feed, getBars } = createLayoutDatafeed(async (ticker) => ({
      ...layoutSymbolInfo(ticker),
      timezone: 'America/New_York',
      session: '0930-1600:23456',
      extendedSession: '0400-2000:23456',
    }))
    getBars.mockResolvedValue({
      bars: Array.from({ length: 20 }, (_, index) => ({
        time: END - (19 - index) * 60_000,
        open: 100 + index,
        high: 101 + index,
        low: 99 + index,
        close: 100 + index,
        volume: 10,
      })),
      noData: true,
    })
    const { main } = await mountChart(
      <TradingChart
        datafeed={feed}
        defaultInterval="1m"
        defaultIndicators={[
          { instanceId: 'vwap', definitionId: 'vwap', inputs: {} },
          {
            instanceId: 'timezone-probe',
            definitionId: 'timezoneProbe',
            inputs: {},
          },
        ]}
        indicatorDefinitions={[timezoneProbe]}
      />,
    )
    const context = contexts.get(main)
    await screen.findByRole('group', { name: 'VWAP values' })
    await screen.findByRole('group', { name: 'Timezone probe values' })
    expect(calculation).toHaveBeenCalledWith(
      expect.any(Array),
      {},
      expect.objectContaining({
        timeZone: 'America/New_York',
        session: '0930-1600:23456',
        sessionMode: 'regular',
      }),
    )
    expect(context).toBeDefined()
    expect(lastFrame(context).length).toBeGreaterThan(0)
    await waitFor(() =>
      expect(
        lastFrame(context)
          .filter((call) => call.op === 'stroke')
          .map((call) => call.style.strokeStyle),
      ).toContain('#ff9800'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Session' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Extended' }),
    )
    await waitFor(() =>
      expect(calculation).toHaveBeenCalledWith(
        expect.any(Array),
        {},
        expect.objectContaining({
          timeZone: 'America/New_York',
          session: '0400-2000:23456',
          sessionMode: 'extended',
        }),
      ),
    )
  })

  it('adds Awesome Oscillator and restores its fast/slow inputs from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const aoData = series(40).map((bar, index) => ({
      ...bar,
      open: 100 + index,
      high: 102 + index,
      low: 98 + index,
      close: 100 + index,
    }))
    const { main, rerender } = await mountChart(
      <TradingChart data={aoData} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Awesome Oscillator, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Awesome Oscillator values',
    })
    expect(values).toHaveTextContent('AO')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Awesome Oscillator' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Fast length' })).toHaveValue(
      5,
    )
    expect(screen.getByRole('spinbutton', { name: 'Slow length' })).toHaveValue(
      34,
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Fast length' }), {
      target: { value: '2' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Slow length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Awesome Oscillator settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Awesome Oscillator settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'fillRect' && call.style.fillStyle === '#26a69a',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...aoData,
          {
            time: END + HOUR,
            open: 160,
            high: 180,
            low: 150,
            close: 175,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'AO layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'awesomeOscillator',
        inputs: { fast: 2, slow: 5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Awesome Oscillator' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Awesome Oscillator values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout AO layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Awesome Oscillator values' })
  })

  it('adds Vortex Indicator and restores its period from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Vortex Indicator, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Vortex Indicator values',
    })
    expect(values).toHaveTextContent('+VI')
    expect(values).toHaveTextContent('−VI')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Vortex Indicator' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(14)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '3' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Vortex Indicator settings' }),
      {
        key: 'Escape',
      },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Vortex Indicator settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#26a69a',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Vortex layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'vortex',
        inputs: { period: 3 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Vortex Indicator' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Vortex Indicator values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Vortex layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Vortex Indicator values' })
  })

  it("adds Kaufman's Adaptive Moving Average and restores its inputs from layout", async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: "Kaufman's Adaptive Moving Average, Overlay",
      }),
    )
    const values = await screen.findByRole('group', {
      name: "Kaufman's Adaptive Moving Average values",
    })
    expect(values).toHaveTextContent('KAMA')
    fireEvent.click(
      screen.getByRole('button', {
        name: "Settings for Kaufman's Adaptive Moving Average",
      }),
    )
    expect(screen.getByRole('spinbutton', { name: 'ER length' })).toHaveValue(
      10,
    )
    expect(screen.getByRole('spinbutton', { name: 'Fast length' })).toHaveValue(
      2,
    )
    expect(screen.getByRole('spinbutton', { name: 'Slow length' })).toHaveValue(
      30,
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'ER length' }), {
      target: { value: '3' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Fast length' }), {
      target: { value: '1' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Slow length' }), {
      target: { value: '4' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', {
        name: "Kaufman's Adaptive Moving Average settings",
      }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: "Kaufman's Adaptive Moving Average settings",
        }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#00bcd4',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'KAMA layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'kaufmanAdaptiveMovingAverage',
        inputs: { period: 3, fast: 1, slow: 4 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', {
        name: "Remove Kaufman's Adaptive Moving Average",
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', {
          name: "Kaufman's Adaptive Moving Average values",
        }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout KAMA layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', {
      name: "Kaufman's Adaptive Moving Average values",
    })
  })

  it('adds Hull Moving Average and restores its overlay settings from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Hull Moving Average, Overlay',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Hull Moving Average values',
    })
    expect(values).toHaveTextContent('HMA')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Hull Moving Average' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(9)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '4' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Hull Moving Average settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Hull Moving Average settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#ab47bc',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'HMA layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'hullMovingAverage',
        inputs: { period: 4 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Hull Moving Average' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Hull Moving Average values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout HMA layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Hull Moving Average values' })
  })

  it('adds Aroon Indicator, edits its length and restores its pane from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Aroon Indicator, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Aroon Indicator values',
    })
    expect(values).toHaveTextContent('Aroon Up')
    expect(values).toHaveTextContent('Aroon Down')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Aroon Indicator' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(25)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '3' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Aroon Indicator settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Aroon Indicator settings' }),
      ).toBeNull(),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 1000000,
            high: 1000000,
            low: 1000000,
            close: 1000000,
            volume: 10,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Aroon layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({ definitionId: 'aroon', inputs: { period: 3 } }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Aroon Indicator' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Aroon Indicator values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Aroon layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Aroon Indicator values' })
  })

  it('adds Donchian Channels as a price overlay and restores its length', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Donchian Channels, Overlay' }),
    )
    const values = await screen.findByRole('group', {
      name: 'Donchian Channels values',
    })
    expect(values).toHaveTextContent('Upper')
    expect(values).toHaveTextContent('Midpoint')
    expect(values).toHaveTextContent('Lower')
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#ff6d00',
        ),
      ).toBe(true),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Donchian Channels' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(20)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Donchian Channels settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Donchian Channels settings' }),
      ).toBeNull(),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 130,
            low: 95,
            close: 120,
            volume: 15,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Donchian layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'donchianChannels',
        inputs: { period: 5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Donchian Channels' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Donchian Channels values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Donchian layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'Donchian Channels values' }),
    ).toBeInTheDocument()
  })

  it("adds Elder's Force Index, edits its length and restores from a saved layout", async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: "Elder's Force Index, Separate pane",
      }),
    )
    const values = await screen.findByRole('group', {
      name: "Elder's Force Index values",
    })
    fireEvent.click(
      screen.getByRole('button', { name: "Settings for Elder's Force Index" }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(13)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '3' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: "Elder's Force Index settings" }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: "Elder's Force Index settings" }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#26a69a',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 110,
            low: 95,
            close: 108,
            volume: 25,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Force layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'elderForceIndex',
        inputs: { period: 3 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: "Remove Elder's Force Index" }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: "Elder's Force Index values" }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Force layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: "Elder's Force Index values" })
  })

  it('adds TRIX and restores its EMA settings from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(45)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'TRIX, Separate pane' }),
    )
    const values = await screen.findByRole('group', { name: 'TRIX values' })
    expect(values).toHaveTextContent('TRIX')
    expect(values).toHaveTextContent('Signal')
    fireEvent.click(screen.getByRole('button', { name: 'Settings for TRIX' }))
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(18)
    expect(
      screen.getByRole('spinbutton', { name: 'Signal length' }),
    ).toHaveValue(9)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '2' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Signal length' }),
      {
        target: { value: '2' },
      },
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'TRIX settings' }), {
      key: 'Escape',
    })
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'TRIX settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(45),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'TRIX layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'trix',
        inputs: { period: 2, signal: 2 },
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Remove TRIX' }))
    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'TRIX values' })).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout TRIX layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'TRIX values' })
  })

  it('adds Percentage Price Oscillator and restores its settings from layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Percentage Price Oscillator, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Percentage Price Oscillator values',
    })
    expect(values).toHaveTextContent('PPO')
    expect(values).toHaveTextContent('Signal')
    expect(values).toHaveTextContent('Histogram')
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Percentage Price Oscillator',
      }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Fast length' })).toHaveValue(
      12,
    )
    expect(screen.getByRole('spinbutton', { name: 'Slow length' })).toHaveValue(
      26,
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Signal length' }),
    ).toHaveValue(9)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Fast length' }), {
      target: { value: '2' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Slow length' }), {
      target: { value: '5' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Signal length' }),
      {
        target: { value: '2' },
      },
    )
    fireEvent.keyDown(
      screen.getByRole('dialog', {
        name: 'Percentage Price Oscillator settings',
      }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Percentage Price Oscillator settings',
        }),
      ).toBeNull(),
    )
    await waitFor(() => {
      const calls = lastFrame(context)
      expect(
        calls.some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true)
      expect(
        calls.some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#ff6d00',
        ),
      ).toBe(true)
      expect(
        calls.some(
          (call) =>
            call.op === 'fillRect' && call.style.fillStyle === '#26a69a',
        ),
      ).toBe(true)
    })
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'PPO layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'ppo',
        inputs: { fast: 2, slow: 5, signal: 2 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove Percentage Price Oscillator',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', {
          name: 'Percentage Price Oscillator values',
        }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout PPO layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', {
      name: 'Percentage Price Oscillator values',
    })
  })

  it('adds Chaikin Money Flow, configures period and restores from a saved layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Chaikin Money Flow, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Chaikin Money Flow values',
    })
    expect(values).toHaveTextContent('CMF')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Chaikin Money Flow' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(20)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Chaikin Money Flow settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chaikin Money Flow settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#26a69a',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 1000,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'CMF layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'chaikinMoneyFlow',
        inputs: { period: 5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Chaikin Money Flow' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Chaikin Money Flow values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout CMF layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Chaikin Money Flow values' })
  })

  it('adds Chaikin Oscillator, configures lengths and restores from a saved layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Chaikin Oscillator, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Chaikin Oscillator values',
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Chaikin Oscillator' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Fast length' })).toHaveValue(
      3,
    )
    expect(screen.getByRole('spinbutton', { name: 'Slow length' })).toHaveValue(
      10,
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Fast length' }), {
      target: { value: '2' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Slow length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Chaikin Oscillator settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chaikin Oscillator settings' }),
      ).toBeNull(),
    )
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#ff6d00',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(40),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Chaikin layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'chaikinOscillator',
        inputs: { fast: 2, slow: 5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Chaikin Oscillator' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Chaikin Oscillator values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Chaikin layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await screen.findByRole('group', { name: 'Chaikin Oscillator values' })
  })

  it('adds the Accumulation/Distribution Line, updates its cumulative value and restores it from a saved layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Accumulation/Distribution Line, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Accumulation/Distribution Line values',
    })
    expect(values).toHaveTextContent('A/D')
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#26a69a',
        ),
      ).toBe(true),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 120,
            volume: 20,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', {
          name: 'Accumulation/Distribution Line values',
        }).textContent,
      ).not.toBe(before),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'ADL layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'accumulationDistribution',
        inputs: {},
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove Accumulation/Distribution Line',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', {
          name: 'Accumulation/Distribution Line values',
        }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout ADL layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', {
        name: 'Accumulation/Distribution Line values',
      }),
    ).toBeInTheDocument()
  })

  it('adds Williams %R, updates its period and restores it from a saved layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Williams %R, Separate pane' }),
    )
    const values = await screen.findByRole('group', {
      name: 'Williams %R values',
    })
    await waitFor(() => expect(values).toHaveTextContent(/[-−]\d+\.\d{2}/))
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Williams %R' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(14)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Williams %R settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Williams %R settings' }),
      ).toBeNull(),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 110,
            volume: 5,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => expect(values.textContent).not.toBe(before))
    expect(
      lastFrame(context).some(
        (call) => call.op === 'stroke' && call.style.strokeStyle === '#ab47bc',
      ),
    ).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Williams R layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'williamsR',
        inputs: { period: 5 },
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Remove Williams %R' }))
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Williams %R values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Williams R layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'Williams %R values' }),
    ).toBeInTheDocument()
  })

  it('adds Keltner Channels as three price overlays and restores its inputs', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, rerender } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Keltner Channels, Overlay' }),
    )
    const values = await screen.findByRole('group', {
      name: 'Keltner Channels values',
    })
    expect(values).toHaveTextContent('Upper')
    expect(values).toHaveTextContent('EMA')
    expect(values).toHaveTextContent('Lower')
    expect(values).toHaveTextContent('104.00')
    expect(values).toHaveTextContent('100.00')
    expect(values).toHaveTextContent('96.00')
    await waitFor(() => {
      const frame = lastFrame(context)
      for (const color of ['#ff6d00', '#2962ff', '#ab47bc'])
        expect(
          frame.some(
            (call) => call.op === 'stroke' && call.style.strokeStyle === color,
          ),
        ).toBe(true)
    })

    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Keltner Channels' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(20)
    expect(screen.getByRole('spinbutton', { name: 'ATR length' })).toHaveValue(
      10,
    )
    expect(
      screen.getByRole('spinbutton', { name: 'ATR multiplier' }),
    ).toHaveValue(2)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'ATR length' }), {
      target: { value: '2' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'ATR multiplier' }),
      {
        target: { value: '1.5' },
      },
    )
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Keltner Channels settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Keltner Channels settings' }),
      ).toBeNull(),
    )
    const before = values.textContent
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 108,
            close: 110,
            volume: 5,
          },
        ]}
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Keltner Channels values' })
          .textContent,
      ).not.toBe(before),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Keltner layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'keltnerChannels',
        inputs: { period: 5, atrPeriod: 2, multiplier: 1.5 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Keltner Channels' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Keltner Channels values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Keltner layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'Keltner Channels values' }),
    ).toBeInTheDocument()
  })

  it('adds Parabolic SAR as a price overlay and recalculates after a reversal', async () => {
    const { main, rerender } = await mountChart(
      <TradingChart data={series(30)} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Parabolic SAR, Overlay' }),
    )
    const values = await screen.findByRole('group', {
      name: 'Parabolic SAR values',
    })
    expect(values).toHaveTextContent('SAR')
    expect(values).toHaveTextContent('99.00')
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#ab47bc',
        ),
      ).toBe(true),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Parabolic SAR' }),
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Acceleration step' }),
    ).toHaveValue(0.02)
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Acceleration step' }),
      { target: { value: '0.05' } },
    )
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Maximum acceleration' }),
      { target: { value: '0.25' } },
    )
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Parabolic SAR settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Parabolic SAR settings' }),
      ).toBeNull(),
    )
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 102,
            low: 90,
            close: 91,
            volume: 5,
          },
        ]}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Parabolic SAR values' }),
      ).toHaveTextContent('101.00'),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Parabolic SAR' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Parabolic SAR values' }),
      ).toBeNull(),
    )
  })

  it('saves and restores Parabolic SAR acceleration settings through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(30)} layoutStorage={storage} />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Parabolic SAR, Overlay' }),
    )
    await screen.findByRole('group', { name: 'Parabolic SAR values' })
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Parabolic SAR' }),
    )
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Acceleration step' }),
      { target: { value: '0.04' } },
    )
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Maximum acceleration' }),
      { target: { value: '0.24' } },
    )
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Parabolic SAR settings' }),
      { key: 'Escape' },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'SAR layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'parabolicSar',
        inputs: { step: 0.04, maximum: 0.24 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Parabolic SAR' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Parabolic SAR values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout SAR layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'Parabolic SAR values' }),
    ).toBeInTheDocument()
  })

  it('adds Money Flow Index (MFI) with a configurable period and recalculates after volume updates', async () => {
    const { rerender } = await mountChart(<TradingChart data={series(30)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Money Flow Index, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Money Flow Index values',
    })
    expect(values).toHaveTextContent('MFI')
    expect(values).toHaveTextContent('50.00')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Money Flow Index' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(14)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Money Flow Index settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Money Flow Index settings' }),
      ).toBeNull(),
    )
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 108,
            close: 110,
            volume: 5,
          },
        ]}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Money Flow Index values' }),
      ).toHaveTextContent('100.00'),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Money Flow Index' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Money Flow Index values' }),
      ).toBeNull(),
    )
  })

  it('saves and restores Money Flow Index period through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(30)} layoutStorage={storage} />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Money Flow Index, Separate pane',
      }),
    )
    await screen.findByRole('group', { name: 'Money Flow Index values' })
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Money Flow Index' }),
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '7' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Money Flow Index settings' }),
      { key: 'Escape' },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'MFI layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({ definitionId: 'mfi', inputs: { period: 7 } }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Money Flow Index' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Money Flow Index values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout MFI layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'Money Flow Index values' }),
    ).toBeInTheDocument()
  })

  it('adds Rate of Change with configurable period, updates data and can be removed', async () => {
    const { rerender } = await mountChart(<TradingChart data={series(30)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Rate of Change, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Rate of Change values',
    })
    expect(values).toHaveTextContent('ROC')
    expect(values).toHaveTextContent('0.00')
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Rate of Change' }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(12)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '6' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Rate of Change settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Rate of Change settings' }),
      ).toBeNull(),
    )
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 112,
            low: 108,
            close: 110,
            volume: 5,
          },
        ]}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Rate of Change values' }),
      ).toHaveTextContent('10.00'),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Rate of Change' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Rate of Change values' }),
      ).toBeNull(),
    )
  })

  it('saves and restores Rate of Change period through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(30)} layoutStorage={storage} />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Rate of Change, Separate pane',
      }),
    )
    await screen.findByRole('group', { name: 'Rate of Change values' })
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Rate of Change' }),
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '6' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Rate of Change settings' }),
      { key: 'Escape' },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'ROC layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({ definitionId: 'roc', inputs: { period: 6 } }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Rate of Change' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Rate of Change values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout ROC layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'Rate of Change values' }),
    ).toBeInTheDocument()
  })

  it('adds CCI with configurable period, updates data and can be removed', async () => {
    const { rerender } = await mountChart(<TradingChart data={series(30)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Commodity Channel Index, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Commodity Channel Index values',
    })
    expect(values).toHaveTextContent('CCI')
    expect(values).toHaveTextContent('0.00')
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Commodity Channel Index',
      }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Length' })).toHaveValue(20)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '5' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Commodity Channel Index settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Commodity Channel Index settings',
        }),
      ).toBeNull(),
    )
    rerender(
      <TradingChart
        data={[
          ...series(30),
          {
            time: END + HOUR,
            open: 100,
            high: 120,
            low: 90,
            close: 115,
            volume: 5,
          },
        ]}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Commodity Channel Index values' }),
      ).toHaveTextContent(/166\.6/),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Commodity Channel Index' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Commodity Channel Index values' }),
      ).toBeNull(),
    )
  })

  it('saves and restores CCI period through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(30)} layoutStorage={storage} />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Commodity Channel Index, Separate pane',
      }),
    )
    await screen.findByRole('group', { name: 'Commodity Channel Index values' })
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Commodity Channel Index',
      }),
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '8' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Commodity Channel Index settings' }),
      { key: 'Escape' },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'CCI layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({ definitionId: 'cci', inputs: { period: 8 } }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Commodity Channel Index' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Commodity Channel Index values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout CCI layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', {
        name: 'Commodity Channel Index values',
      }),
    ).toBeInTheDocument()
  })

  it('saves and restores Average True Range period through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(30)} layoutStorage={storage} />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Average True Range, Separate pane',
      }),
    )
    await screen.findByRole('group', { name: 'Average True Range values' })
    fireEvent.click(
      screen.getByRole('button', { name: 'Settings for Average True Range' }),
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '7' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Average True Range settings' }),
      { key: 'Escape' },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'ATR layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'atr',
        inputs: { period: 7 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Average True Range' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Average True Range values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout ATR layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'Average True Range values' }),
    ).toBeInTheDocument()
  })

  it('saves and restores Stochastic inputs through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(40)} layoutStorage={storage} />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Stochastic Oscillator, Separate pane',
      }),
    )
    await screen.findByRole('group', { name: 'Stochastic Oscillator values' })
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Stochastic Oscillator',
      }),
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Lookback' }), {
      target: { value: '10' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: '%K smoothing' }), {
      target: { value: '2' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: '%D smoothing' }), {
      target: { value: '4' },
    })
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Stochastic Oscillator settings' }),
      { key: 'Escape' },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Stochastic layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({
        definitionId: 'stochastic',
        inputs: { lookback: 10, kSmoothing: 2, dSmoothing: 4 },
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Stochastic Oscillator' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Stochastic Oscillator values' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Stochastic layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', {
        name: 'Stochastic Oscillator values',
      }),
    ).toBeInTheDocument()
  })

  it('saves and restores a Volume indicator through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(<TradingChart data={series(30)} layoutStorage={storage} />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Volume, Separate pane' }),
    )
    expect(
      await screen.findByRole('group', { name: 'Volume values' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Volume layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).indicators).toEqual([
      expect.objectContaining({ definitionId: 'volume' }),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Remove Volume' }))
    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'Volume values' })).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Volume layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    expect(
      await screen.findByRole('group', { name: 'Volume values' }),
    ).toBeInTheDocument()
  })

  it('adds and configures Stochastic Oscillator in a separate pane', async () => {
    const { main } = await mountChart(<TradingChart data={series(60)} />)
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Stochastic Oscillator, Separate pane',
      }),
    )
    const values = await screen.findByRole('group', {
      name: 'Stochastic Oscillator values',
    })
    expect(values).toHaveTextContent('%K')
    expect(values).toHaveTextContent('%D')
    const stochasticLines = () =>
      lastFrame(context).filter(
        (call) =>
          call.op === 'stroke' &&
          ['#2962ff', '#ff6d00'].includes(String(call.style.strokeStyle)),
      )
    await waitFor(() =>
      expect(stochasticLines().length).toBeGreaterThanOrEqual(2),
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Settings for Stochastic Oscillator',
      }),
    )
    expect(screen.getByRole('spinbutton', { name: 'Lookback' })).toHaveValue(14)
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Lookback' }), {
      target: { value: '5' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: '%K smoothing' }), {
      target: { value: '2' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: '%D smoothing' }), {
      target: { value: '2' },
    })
    expect(screen.getByRole('spinbutton', { name: 'Lookback' })).toHaveValue(5)
    expect(
      screen.getByRole('spinbutton', { name: '%K smoothing' }),
    ).toHaveValue(2)
    expect(
      screen.getByRole('spinbutton', { name: '%D smoothing' }),
    ).toHaveValue(2)
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Stochastic Oscillator settings' }),
      { key: 'Escape' },
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Stochastic Oscillator settings',
        }),
      ).toBeNull(),
    )
    expect(
      screen.getByRole('group', { name: 'Stochastic Oscillator values' }),
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Stochastic Oscillator' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Stochastic Oscillator values' }),
      ).toBeNull(),
    )
  })

  it('registers and searches a caller-defined indicator', async () => {
    const custom: IndicatorDefinition = {
      id: 'customLine',
      name: 'Custom Trend',
      shortName: 'Trend',
      pane: 'overlay',
      inputs: [],
      plots: [{ id: 'trend', name: 'Trend', type: 'line', color: '#00aaff' }],
      calculate(input) {
        return input.map((bar) => ({
          time: bar.time,
          values: { trend: bar.close + 1 },
        }))
      },
    }
    const { main } = await mountChart(
      <TradingChart indicatorDefinitions={[custom]} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search indicators' }),
      { target: { value: 'custom' } },
    )
    fireEvent.click(
      await screen.findByRole('button', { name: 'Custom Trend, Overlay' }),
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Custom Trend values' }),
      ).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(
        lastFrame(contexts.get(main)).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#00aaff',
        ),
      ).toBe(true),
    )
  })

  it('filters definitions that fail calculation validation and permits repeated instances', async () => {
    const unavailable: IndicatorDefinition = {
      id: 'broken',
      name: 'Broken study',
      shortName: 'Broken',
      pane: 'overlay',
      inputs: [],
      plots: [{ id: 'line', name: 'Line', type: 'line', color: '#fff' }],
      calculate: () => {
        throw new Error('not computable')
      },
    }
    await mountChart(<TradingChart indicatorDefinitions={[unavailable]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search indicators' }),
      { target: { value: 'broken' } },
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'No available indicators',
    )
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search indicators' }),
      { target: { value: 'Moving Average' } },
    )
    const result = await screen.findByRole('button', {
      name: 'Moving Average, Overlay',
    })
    fireEvent.click(result)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Moving Average, Overlay' }),
    )
    expect(
      screen.getAllByRole('group', { name: 'Moving Average values' }),
    ).toHaveLength(2)
  })

  it('reports controlled indicator changes without applying them before the parent update', async () => {
    const onIndicatorsChange = vi.fn()
    const { main, rerender } = await mountChart(
      <TradingChart indicators={[]} onIndicatorsChange={onIndicatorsChange} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    fireEvent.click(
      screen.getByRole('button', { name: 'Moving Average, Overlay' }),
    )
    expect(onIndicatorsChange).toHaveBeenCalledTimes(1)
    expect(onIndicatorsChange.mock.calls[0]![0]).toHaveLength(1)
    const proposed = onIndicatorsChange.mock.calls[0]![0]
    expect(
      screen.queryByRole('group', { name: 'Moving Average values' }),
    ).toBeNull()
    rerender(
      <TradingChart
        indicators={proposed}
        onIndicatorsChange={onIndicatorsChange}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'Moving Average values' }),
      ).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(
        lastFrame(contexts.get(main)).some(
          (call) =>
            call.op === 'stroke' && call.style.strokeStyle === '#2962ff',
        ),
      ).toBe(true),
    )
  })

  it('edits one indicator instance and removes it without affecting peers', async () => {
    await mountChart(
      <TradingChart
        defaultIndicators={[
          { instanceId: 'sma-a', definitionId: 'sma', inputs: { period: 9 } },
          { instanceId: 'sma-b', definitionId: 'sma', inputs: { period: 14 } },
        ]}
      />,
    )
    const first = screen.getAllByRole('group', {
      name: 'Moving Average values',
    })[0]!
    const before = first.textContent
    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Settings for Moving Average',
      })[0]!,
    )
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Length' }), {
      target: { value: '20' },
    })
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Moving Average settings' }),
      ).toBeInTheDocument(),
    )
    fireEvent.keyDown(
      screen.getByRole('dialog', { name: 'Moving Average settings' }),
      { key: 'Escape' },
    )
    await waitFor(() => expect(first.textContent).not.toBe(before))
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Remove Moving Average' })[0]!,
    )
    expect(
      screen.getAllByRole('group', { name: 'Moving Average values' }),
    ).toHaveLength(1)
  })

  it('stacks separate indicators and extends the shared crosshair through every pane', async () => {
    const { main, overlay } = await mountChart(<TradingChart />)
    const add = async (name: string, shortName: string) => {
      fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
      const dialog = screen.getByRole('dialog', { name: 'Indicators' })
      fireEvent.click(within(dialog).getByRole('button', { name }))
      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: 'Indicators' })).toBeNull(),
      )
      await waitFor(() =>
        expect(
          lastFrame(contexts.get(main)).some(
            (call) => call.op === 'fillText' && call.args[0] === shortName,
          ),
        ).toBe(true),
      )
    }
    await add('Relative Strength Index, Separate pane', 'RSI')
    const singlePane = lastFrame(contexts.get(main))
      .filter((call) => call.op === 'fillText' && call.args[0] === 'RSI')
      .map((call) => call.args[2])
    await add('MACD, Separate pane', 'MACD')
    const multiPane = lastFrame(contexts.get(main))
      .filter(
        (call) =>
          call.op === 'fillText' &&
          ['RSI', 'MACD'].includes(String(call.args[0])),
      )
      .map((call) => [call.args[0], call.args[2]])
    expect(new Set(multiPane.map((call) => call[1])).size).toBe(2)
    expect(singlePane.length).toBeGreaterThan(0)
    const separators = screen.getAllByRole('separator')
    expect(separators).toHaveLength(2)
    expect(separators[0]).toHaveAttribute('aria-valuenow', '120')
    const timeColumns = candleWicks(contexts.get(main))
    fireEvent.pointerDown(separators[0]!, {
      button: 0,
      clientY: 100,
    })
    fireEvent.pointerMove(separators[0]!, { clientY: 116 })
    fireEvent.pointerUp(separators[0]!, { button: 0, clientY: 116 })
    await waitFor(() =>
      expect(separators[0]).toHaveAttribute('aria-valuenow', '104'),
    )
    expect(candleWicks(contexts.get(main))).toEqual(timeColumns)
    const lowerPaneBefore = Number(separators[1]!.getAttribute('aria-valuenow'))
    separators[1]!.focus()
    fireEvent.keyDown(separators[1]!, { key: 'ArrowUp' })
    expect(separators[1]).toHaveAttribute(
      'aria-valuenow',
      String(lowerPaneBefore + 8),
    )
    const plotTotalHeight = PLOT_HEIGHT - 28
    fireEvent.pointerMove(overlay, {
      clientX: 400,
      clientY: plotTotalHeight - 10,
    })
    await nextFrame(overlay)
    const overlayCalls = contexts.get(overlay)?.calls ?? []
    let overlayStart = 0
    overlayCalls.forEach((call, index) => {
      if (call.op === 'clearRect') overlayStart = index
    })
    expect(
      overlayCalls
        .slice(overlayStart)
        .some(
          (call) => call.op === 'lineTo' && call.args[1] === plotTotalHeight,
        ),
    ).toBe(true)
  })

  it('does not render indicator-pane separators without separate panes', async () => {
    await mountChart(<TradingChart data={series(30)} />)
    expect(screen.queryAllByRole('separator')).toHaveLength(0)
  })

  it('saves and restores resized indicator pane proportions', async () => {
    const records: ChartLayoutRecord[] = []
    const { main } = await mountChart(
      <TradingChart
        data={series(80)}
        layoutStorage={createLayoutStorage(records)}
      />,
    )
    const add = async (name: string) => {
      fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
      const dialog = screen.getByRole('dialog', { name: 'Indicators' })
      fireEvent.click(await within(dialog).findByRole('button', { name }))
      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: 'Indicators' })).toBeNull(),
      )
    }
    await add('Relative Strength Index, Separate pane')
    await add('MACD, Separate pane')
    const separator = screen.getAllByRole('separator')[0]!
    fireEvent.pointerDown(separator, { button: 0, clientY: 100 })
    fireEvent.pointerMove(separator, { clientY: 116 })
    fireEvent.pointerUp(separator, { button: 0, clientY: 116 })
    await waitFor(() =>
      expect(separator).toHaveAttribute('aria-valuenow', '104'),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Pane ratios' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(
      parseLayoutState(records[0]!.content).indicatorPaneHeightRatios,
    ).toHaveLength(2)

    fireEvent.pointerDown(separator, { button: 0, clientY: 100 })
    fireEvent.pointerMove(separator, { clientY: 140 })
    fireEvent.pointerUp(separator, { button: 0, clientY: 140 })
    await waitFor(() =>
      expect(separator).toHaveAttribute('aria-valuenow', '64'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Pane ratios' }),
    )
    await waitFor(() =>
      expect(separator).toHaveAttribute('aria-valuenow', '104'),
    )
    expect(candleWicks(contexts.get(main))).toHaveLength(80)
  })

  it('opens the object tree empty state without adding objects', async () => {
    await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      screen.getByRole('dialog', { name: 'Object tree' }),
    ).toHaveTextContent('No drawing objects yet')
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(screen.queryAllByRole('treeitem')).toHaveLength(0)
  })

  it('opens Go to, treats the field as UTC and jumps within loaded bars', async () => {
    const values = series(1000)
    const { main } = await mountChart(<TradingChart data={values} />)
    const beforeLabels = lastFrame(contexts.get(main))
      .filter(
        (call) =>
          call.op === 'fillText' && Number(call.args[2]) >= PLOT_HEIGHT - 21,
      )
      .map((call) => call.args[0])
    fireEvent.click(screen.getByRole('button', { name: 'Go to' }))
    const dialog = screen.getByRole('dialog', { name: 'Go to date' })
    expect(dialog).toHaveTextContent('Date and time (UTC)')
    fireEvent.change(screen.getByLabelText('Date and time (UTC)'), {
      target: { value: new Date(values[200]!.time).toISOString().slice(0, 16) },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Go to' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Go to date' })).toBeNull(),
    )
    const axisLabels = () =>
      lastFrame(contexts.get(main))
        .filter(
          (call) =>
            call.op === 'fillText' && Number(call.args[2]) >= PLOT_HEIGHT - 21,
        )
        .map((call) => call.args[0])
    await waitFor(() => expect(axisLabels).not.toEqual(beforeLabels))
  })

  it('loads older feed history before jumping to that UTC time', async () => {
    const datafeed = createSyntheticDatafeed()
    const { main } = await mountChart(
      <TradingChart datafeed={datafeed} defaultInterval="1m" />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/650 bars/),
    )
    const before = lastFrame(contexts.get(main))
      .filter(
        (call) =>
          call.op === 'fillText' && Number(call.args[2]) >= PLOT_HEIGHT - 21,
      )
      .map((call) => call.args[0])
    const target = Date.now() - 5 * 24 * 60 * 60_000
    fireEvent.click(screen.getByRole('button', { name: 'Go to' }))
    fireEvent.change(screen.getByLabelText('Date and time (UTC)'), {
      target: { value: new Date(target).toISOString().slice(0, 16) },
    })
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Go to date' })).getByRole(
        'button',
        { name: 'Go to' },
      ),
    )
    await waitFor(
      () =>
        expect(screen.queryByRole('dialog', { name: 'Go to date' })).toBeNull(),
      { timeout: 5000 },
    )
    const after = () =>
      lastFrame(contexts.get(main))
        .filter(
          (call) =>
            call.op === 'fillText' && Number(call.args[2]) >= PLOT_HEIGHT - 21,
        )
        .map((call) => call.args[0])
    await waitFor(() => expect(after()).not.toEqual(before))
  })

  it('keeps only one dialog open when switching from settings to symbol search', async () => {
    await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    expect(
      screen.getByRole('dialog', { name: 'Chart settings' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Symbol search' }))
    expect(
      screen.getByRole('dialog', { name: 'Symbol search' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Chart settings' })).toBeNull()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
  })

  it('labels the first button with the ticker', () => {
    render(<TradingChart symbol="acme" />)
    // The stylesheet uppercases the ticker on screen.
    expect(
      screen.getByRole('button', { name: 'Symbol search' }),
    ).toHaveTextContent('acme')
  })

  it('enables the implemented drawing tools and keeps later tools unavailable', () => {
    render(<TradingChart />)
    const group = screen.getByRole('group', { name: 'Drawing tools' })
    const buttons = within(group).getAllByRole('button')
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Cursor',
      'Trend line',
      'Fibonacci retracement',
      'Fibonacci Fan',
      'Fibonacci Arcs',
      'Fibonacci Circles',
      'Fibonacci Spiral',
      'Fibonacci Wedge',
      'Gann Fan',
      'Fibonacci Channel',
      'Fibonacci Time Zones',
      'Trend-Based Fib Extension',
      'Patterns',
      'Prediction and measurement tools',
      'Geometric shapes',
      'Annotation tools',
      'Icons',
      'Measure',
      'Zoom in',
      'Magnet mode: Off',
      'Stay in drawing mode',
      'Lock all drawing tools',
      'Hide all drawing tools',
      'Remove all drawing tools',
      'Object tree',
    ])
    for (const index of [23]) {
      expect(buttons[index]).toHaveAttribute('aria-disabled', 'true')
      expect(buttons[index]).toHaveAttribute('tabindex', '-1')
    }
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'true')
    expect(buttons[1]).not.toHaveAttribute('aria-disabled')
    expect(buttons[2]).not.toHaveAttribute('aria-disabled')
    expect(buttons[3]).not.toHaveAttribute('aria-disabled')
    expect(buttons[4]).not.toHaveAttribute('aria-disabled')
    expect(buttons[5]).not.toHaveAttribute('aria-disabled')
    expect(buttons[6]).not.toHaveAttribute('aria-disabled')
    expect(buttons[7]).not.toHaveAttribute('aria-disabled')
    expect(buttons[8]).not.toHaveAttribute('aria-disabled')
    expect(buttons[9]).not.toHaveAttribute('aria-disabled')
    expect(buttons[10]).not.toHaveAttribute('aria-disabled')
    expect(buttons[11]).not.toHaveAttribute('aria-disabled')
    expect(buttons[12]).not.toHaveAttribute('aria-disabled')
    expect(buttons[13]).not.toHaveAttribute('aria-disabled')
    expect(buttons[14]).not.toHaveAttribute('aria-disabled')
    expect(buttons[15]).not.toHaveAttribute('aria-disabled')
    expect(buttons[16]).not.toHaveAttribute('aria-disabled')
    expect(buttons[17]).not.toHaveAttribute('aria-disabled')
    expect(buttons[18]).not.toHaveAttribute('aria-disabled')
    expect(buttons[19]).not.toHaveAttribute('aria-disabled')
    expect(buttons[20]).not.toHaveAttribute('aria-disabled')
    expect(buttons[21]).not.toHaveAttribute('aria-disabled')
    expect(buttons[22]).not.toHaveAttribute('aria-disabled')
    expect(buttons[24]).not.toHaveAttribute('aria-disabled')
  })

  it('creates a persistent Price range and ignores degenerate drags', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candlesBefore = candleWicks(context)
    const rangeRect = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            Number(call.args[0]) > 0 &&
            Number(call.args[2]) > 8 &&
            Number(call.args[3]) > 8,
        )
        .at(-1)?.args
    await choosePriceRange()
    dragPlot(overlay, [140, 125], [440, 350])

    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            call.args[0].includes('bars ·'),
        ),
      ).toBe(true),
    )
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(candleWicks(context)).toEqual(candlesBefore)
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const beforeMove = rangeRect()
    expect(beforeMove).toBeDefined()
    dragPlot(
      overlay,
      [
        Number(beforeMove![0]) + Number(beforeMove![2]) / 2,
        Number(beforeMove![1]) + Number(beforeMove![3]) / 2,
      ],
      [
        Number(beforeMove![0]) + Number(beforeMove![2]) / 2 + 32,
        Number(beforeMove![1]) + Number(beforeMove![3]) / 2 + 20,
      ],
    )
    await waitFor(() => expect(rangeRect()).not.toEqual(beforeMove))

    await choosePriceRange()
    dragPlot(overlay, [220, 220], [225, 226])
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findAllByRole('treeitem')).toHaveLength(1)
    expect(
      screen.getByRole('treeitem', { name: /Price range 1/i }),
    ).toBeInTheDocument()
  })

  it('replaces the prior Price range and restores it with Undo/Redo', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const rangeLabels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' && String(call.args[0]).includes('bars ·'),
        )
        .map((call) => String(call.args[0]))
    const rangeGeometry = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            Number(call.args[0]) > 0 &&
            Number(call.args[2]) > 8 &&
            Number(call.args[3]) > 8,
        )
        .at(-1)?.args

    fireEvent.click(
      screen.getByRole('button', { name: 'Stay in drawing mode' }),
    )
    await choosePriceRange()
    dragPlot(overlay, [150, 120], [390, 300])
    await waitFor(() => expect(rangeLabels()).toHaveLength(1))
    const firstGeometry = rangeGeometry()
    dragPlot(overlay, [180, 340], [550, 140])
    await waitFor(() => expect(rangeGeometry()).not.toEqual(firstGeometry))
    const secondGeometry = rangeGeometry()
    expect(
      screen.getByRole('button', { name: 'Prediction and measurement tools' }),
    ).toHaveAttribute('aria-pressed', 'true')

    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    fireEvent.click(undo)
    await waitFor(() => expect(rangeGeometry()).toEqual(firstGeometry))
    fireEvent.click(redo)
    await waitFor(() => expect(rangeGeometry()).toEqual(secondGeometry))
  })

  it('creates an absolute Date and Price Range and updates its bounds on edit', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            call.args[0].includes(' UTC') &&
            call.args[0].includes(' bars · '),
        )
        .map((call) => call.args[0])

    await chooseDatePriceRangeTool()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 160, clientY: 130 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 160, clientY: 130 })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )
    expect(labels()).toHaveLength(0)
    dragPlot(overlay, [160, 130], [450, 340])
    await waitFor(() => expect(labels()).toHaveLength(1))
    const initialLabel = labels()[0]
    expect(initialLabel).toContain('UTC')
    expect(initialLabel).toContain('bars · ')
    expect(initialLabel).toContain('Δ ')
    expect(candleWicks(context)).toEqual(candles)
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Date and Price Range 1/i }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    dragPlot(overlay, [300, 240], [330, 270])
    await waitFor(() => expect(labels()[0]).not.toBe(initialLabel))
    const edited = labels()[0]
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(labels()[0]).toBe(initialLabel))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(labels()[0]).toBe(edited))
  })

  it('creates and reanchors Anchored VWAP without changing the view', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            call.args[0].startsWith('AVWAP '),
        )
        .map((call) => call.args[0])
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === '#9598a1',
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])

    await chooseAnchoredVwapTool()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 300, clientY: 260 })
    await waitFor(() => expect(labels()).toHaveLength(1))
    expect(labels()[0]).toMatch(/^AVWAP /)
    expect(candleWicks(context)).toEqual(candles)
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await waitFor(() => expect(handles()).toHaveLength(1))

    const originalHandle = handles()[0]!
    dragPlot(
      overlay,
      [originalHandle[0], originalHandle[1]],
      [originalHandle[0] + 18, originalHandle[1] + 22],
    )
    await waitFor(() => expect(handles()[0]).not.toEqual(originalHandle))
    const editedHandle = handles()[0]
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()[0]).toEqual(originalHandle))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()[0]).toEqual(editedHandle))

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Anchored VWAP 1/i }),
    ).toBeInTheDocument()
  })

  it('clears Anchored VWAP history when the symbol changes', async () => {
    const { overlay, rerender } = await mountChart(
      <TradingChart symbol="DEMO" data={series(30)} />,
    )
    await chooseAnchoredVwapTool()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 240, clientY: 220 })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
        'aria-disabled',
      ),
    )
    rerender(<TradingChart symbol="ACME" data={series(30)} />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
      expect(screen.getByRole('button', { name: 'Redo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
    })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('creates Long and Short Positions with valid stop direction and repeated placement', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candlePositions = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillRect' &&
            (call.style.fillStyle === '#089981' ||
              call.style.fillStyle === '#f23645') &&
            Number(call.args[2]) === 1 &&
            (call.args[0] as number) < PLOT_WIDTH - AXIS_WIDTH,
        )
        .map((call) => call.args[0] as number)
    const candles = candlePositions()
    const stay = screen.getByRole('button', { name: 'Stay in drawing mode' })
    fireEvent.click(stay)

    await choosePositionTool('Long position')
    dragPlot(overlay, [160, 150], [390, 340])
    expect(
      screen.getByRole('button', { name: 'Prediction and measurement tools' }),
    ).toHaveAttribute('aria-pressed', 'true')
    dragPlot(overlay, [210, 180], [480, 355])

    await choosePositionTool('Short position')
    dragPlot(overlay, [200, 340], [540, 160])
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'fillText' &&
            String(call.args[0]).startsWith('Short ·'),
        ),
      ).toBe(true),
    )
    const invalidShortBefore = lastFrame(context).filter(
      (call) =>
        call.op === 'fillText' && String(call.args[0]).startsWith('Short ·'),
    ).length
    dragPlot(overlay, [210, 150], [500, 350])
    await waitFor(() =>
      expect(
        lastFrame(context).filter(
          (call) =>
            call.op === 'fillText' &&
            String(call.args[0]).startsWith('Short ·'),
        ),
      ).toHaveLength(invalidShortBefore),
    )

    await waitFor(() => {
      const calls = lastFrame(context)
      expect(
        calls.some(
          (call) =>
            call.op === 'fillText' && String(call.args[0]).startsWith('Long ·'),
        ),
      ).toBe(true)
      expect(
        calls.some(
          (call) =>
            call.op === 'fillText' &&
            String(call.args[0]).startsWith('Short ·'),
        ),
      ).toBe(true)
    })
    expect(
      lastFrame(context).filter(
        (call) =>
          call.op === 'fillText' && String(call.args[0]).startsWith('Short ·'),
      ),
    ).toHaveLength(invalidShortBefore)
    expect(candlePositions()).toEqual(candles)

    fireEvent.click(screen.getByRole('button', { name: 'Cursor' }))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findAllByRole('treeitem')).toHaveLength(3)
    expect(
      await screen.findByRole('treeitem', { name: /Long position 1/i }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Long position 2/i }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Short position 3/i }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Long position 1' }))
    const longLabel = () =>
      lastFrame(context).find(
        (call) =>
          call.op === 'fillText' && String(call.args[0]).startsWith('Long ·'),
      )?.args[0]
    const originalLabel = longLabel()
    expect(originalLabel).toBeDefined()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    dragPlot(overlay, [390, 340], [390, 310])
    await waitFor(() => expect(longLabel()).not.toBe(originalLabel))
    const editedLabel = longLabel()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(longLabel()).toBe(originalLabel))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(longLabel()).toBe(editedLabel))

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findAllByRole('treeitem')).toHaveLength(3)
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    fireEvent.click(undo)
    await waitFor(() =>
      expect(redo).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(undo)
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    await waitFor(() => expect(screen.getAllByRole('treeitem')).toHaveLength(2))
    expect(
      screen.queryByRole('treeitem', { name: /Short position 3/i }),
    ).toBeNull()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(redo)
    await waitFor(() =>
      expect(undo).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(redo)
    await waitFor(() =>
      expect(undo).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findAllByRole('treeitem')).toHaveLength(3)
  })

  it('places icon markers without changing the view and repeats in stay mode', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const initialCandles = candleWicks(context)
    const icons = screen.getByRole('button', { name: 'Icons' })

    await placeIconMarker(overlay, 'Star', [170, 140])
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(icons).not.toHaveAttribute('aria-pressed', 'true')
    const markerPaths = () =>
      lastFrame(context)
        .filter((call) => call.op === 'moveTo' || call.op === 'lineTo')
        .map((call) => [call.op, call.args[0], call.args[1]])
    const beforeMove = markerPaths()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 180, clientY: 140 })
    fireEvent.pointerMove(overlay, { clientX: 225, clientY: 160 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 225, clientY: 160 })
    await waitFor(() => expect(markerPaths()).not.toEqual(beforeMove))

    const stay = screen.getByRole('button', { name: 'Stay in drawing mode' })
    fireEvent.click(stay)
    expect(stay).toHaveAttribute('aria-pressed', 'true')
    await chooseIconMarker('Star')
    clickPlotPoint(overlay, [260, 190])
    expect(icons).toHaveAttribute('aria-pressed', 'true')
    clickPlotPoint(overlay, [320, 235])
    await placeIconMarker(overlay, 'Flag', [400, 175])
    await placeIconMarker(overlay, 'Circle', [500, 225])
    await placeIconMarker(overlay, 'Arrow', [600, 275])
    expect(candleWicks(context)).toEqual(initialCandles)

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    for (const name of [
      'Star marker 1',
      'Star marker 2',
      'Star marker 3',
      'Flag marker 4',
      'Circle marker 5',
      'Arrow marker 6',
    ])
      expect(
        await screen.findByRole('treeitem', { name: new RegExp(name, 'i') }),
      ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    fireEvent.click(undo)
    await waitFor(() =>
      expect(redo).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      screen.queryByRole('treeitem', { name: /Arrow marker 6/i }),
    ).toBeNull()
    expect(
      screen.getByRole('treeitem', { name: /Circle marker 5/i }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(redo)
    await waitFor(() =>
      expect(undo).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Arrow marker 6/i }),
    ).toBeInTheDocument()
  })

  it('creates, moves, edits and history-restores a text annotation', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const originalText = 'Initial note'
    const layout = layoutTextAnnotation(originalText)
    const textBox = (text: string) => {
      const boxLayout = layoutTextAnnotation(text)
      const call = lastFrame(context)
        .filter(
          (item) =>
            item.op === 'fillRect' &&
            item.args[2] === boxLayout.width &&
            item.args[3] === boxLayout.height,
        )
        .at(-1)
      return call
        ? { x: call.args[0] as number, y: call.args[1] as number }
        : null
    }
    const drawnText = () =>
      lastFrame(context)
        .filter((call) => call.op === 'fillText')
        .map((call) => String(call.args[0]))

    await placeTextAnnotation(overlay, originalText)
    await waitFor(() => expect(textBox(originalText)).not.toBeNull())
    const initialBox = textBox(originalText)!
    const dragStart = {
      x: initialBox.x + layout.width / 2,
      y: initialBox.y + layout.height / 2,
    }
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: dragStart.x,
      clientY: dragStart.y,
    })
    fireEvent.pointerMove(overlay, {
      clientX: dragStart.x + 36,
      clientY: dragStart.y + 18,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: dragStart.x + 36,
      clientY: dragStart.y + 18,
    })
    await waitFor(() =>
      expect(textBox(originalText)?.x).toBeGreaterThan(initialBox.x + 10),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    const edit = await screen.findByRole('button', {
      name: 'Edit text for Text annotation 1',
    })
    fireEvent.click(edit)
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Text for Text annotation 1' }),
      { target: { value: 'Updated note' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save text' }))
    await waitFor(() => expect(drawnText()).toContain('Updated note'))
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    expect(undo).not.toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(undo)
    await waitFor(() => {
      expect(drawnText()).toContain(originalText)
      expect(drawnText()).not.toContain('Updated note')
    })
    fireEvent.click(redo)
    await waitFor(() => expect(drawnText()).toContain('Updated note'))
    expect(redo).toHaveAttribute('aria-disabled', 'true')
  })

  it('cancels Text placement with Escape and returns to Cursor', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(20)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Text' }))
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 180,
      clientY: 160,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 180,
      clientY: 160,
    })
    const dialog = await screen.findByRole('dialog', {
      name: 'Text annotation',
    })
    fireEvent.change(
      within(dialog).getByRole('textbox', { name: 'Text annotation' }),
      { target: { value: 'Discarded note' } },
    )
    fireEvent.keyDown(dialog, { key: 'Escape' })
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Text annotation' }),
      ).toBeNull(),
    )
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('opens Callout text after two anchors and commits only saved text', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const chooseCallout = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
      fireEvent.click(
        await screen.findByRole('menuitemradio', { name: 'Callout' }),
      )
    }
    const placeCalloutAnchors = async () => {
      fireEvent.pointerDown(overlay, {
        pointerId: 41,
        button: 0,
        clientX: 180,
        clientY: 170,
      })
      fireEvent.pointerUp(overlay, {
        pointerId: 41,
        button: 0,
        clientX: 180,
        clientY: 170,
      })
      fireEvent.pointerMove(overlay, { clientX: 420, clientY: 300 })
      await waitFor(() =>
        expect(
          lastFrame(context).some(
            (call) => call.op === 'fillText' && call.args[0] === 'Callout',
          ),
        ).toBe(true),
      )
      fireEvent.pointerDown(overlay, {
        pointerId: 42,
        button: 0,
        clientX: 420,
        clientY: 300,
      })
      fireEvent.pointerUp(overlay, {
        pointerId: 42,
        button: 0,
        clientX: 420,
        clientY: 300,
      })
    }

    await chooseCallout()
    await placeCalloutAnchors()
    const canceledDialog = await screen.findByRole('dialog', {
      name: 'Callout text',
    })
    fireEvent.click(
      within(canceledDialog).getByRole('button', { name: 'Cancel' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Callout text' })).toBeNull(),
    )
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    await chooseCallout()
    await placeCalloutAnchors()
    const saveDialog = await screen.findByRole('dialog', {
      name: 'Callout text',
    })
    fireEvent.change(
      within(saveDialog).getByRole('textbox', { name: 'Callout text' }),
      { target: { value: 'Resistance' } },
    )
    fireEvent.click(
      within(saveDialog).getByRole('button', { name: 'Save callout' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Callout text' })).toBeNull(),
    )
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Callout/ }),
    ).toBeInTheDocument()
  })

  it('edits, moves, history-restores and layout-restores a Callout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const selectCallout = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
      fireEvent.click(
        await screen.findByRole('menuitemradio', { name: 'Callout' }),
      )
    }
    const placeCallout = async (text: string) => {
      await selectCallout()
      fireEvent.pointerDown(overlay, {
        pointerId: 51,
        button: 0,
        clientX: 180,
        clientY: 180,
      })
      fireEvent.pointerUp(overlay, {
        pointerId: 51,
        button: 0,
        clientX: 180,
        clientY: 180,
      })
      fireEvent.pointerMove(overlay, { clientX: 420, clientY: 300 })
      fireEvent.pointerDown(overlay, {
        pointerId: 52,
        button: 0,
        clientX: 420,
        clientY: 300,
      })
      fireEvent.pointerUp(overlay, {
        pointerId: 52,
        button: 0,
        clientX: 420,
        clientY: 300,
      })
      const dialog = await screen.findByRole('dialog', { name: 'Callout text' })
      fireEvent.change(
        within(dialog).getByRole('textbox', { name: 'Callout text' }),
        { target: { value: text } },
      )
      fireEvent.click(
        within(dialog).getByRole('button', { name: 'Save callout' }),
      )
      await waitFor(() =>
        expect(
          lastFrame(context).some(
            (call) => call.op === 'fillText' && call.args[0] === text,
          ),
        ).toBe(true),
      )
    }
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === '#9598a1',
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])

    await placeCallout('Resistance')
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Callout/ }),
    ).toBeInTheDocument()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Edit text for Callout 1' }),
    )
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Text for Callout 1' }),
      { target: { value: 'Support' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save text' }))
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) => call.op === 'fillText' && call.args[0] === 'Support',
        ),
      ).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) => call.op === 'fillText' && call.args[0] === 'Resistance',
        ),
      ).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) => call.op === 'fillText' && call.args[0] === 'Support',
        ),
      ).toBe(true),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    await waitFor(() => expect(handles()).toHaveLength(2))
    const beforeBodyMove = handles()
    const boxLayout = layoutTextAnnotation('Support')
    const boxCall = lastFrame(context)
      .filter(
        (call) =>
          call.op === 'fillRect' &&
          call.args[2] === boxLayout.width &&
          call.args[3] === boxLayout.height,
      )
      .at(-1)!
    const boxCenter: [number, number] = [
      Number(boxCall.args[0]) + boxLayout.width / 2,
      Number(boxCall.args[1]) + boxLayout.height / 2,
    ]
    dragPlot(overlay, boxCenter, [boxCenter[0] + 18, boxCenter[1] + 12])
    await waitFor(() => expect(handles()).not.toEqual(beforeBodyMove))
    const afterBodyMove = handles()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(beforeBodyMove))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(afterBodyMove))

    const beforeAnchorMove = handles()
    dragPlot(
      overlay,
      [beforeAnchorMove[0]![0], beforeAnchorMove[0]![1]],
      [beforeAnchorMove[0]![0] + 16, beforeAnchorMove[0]![1] + 8],
    )
    await waitFor(() => expect(handles()).not.toEqual(beforeAnchorMove))
    const afterAnchorMove = handles()
    expect(afterAnchorMove[1]).toEqual(beforeAnchorMove[1])
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(beforeAnchorMove))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(afterAnchorMove))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Callout layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = parseLayoutState(records[0]!.content).drawings[0]!
    expect(saved.type).toBe('callout')
    expect(saved.text).toBe('Support')
    expect(saved.anchors).toHaveLength(2)

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Callout layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('button', { name: 'Edit text for Callout 1' }),
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Edit text for Callout 1' }),
    )
    expect(
      screen.getByRole('textbox', { name: 'Text for Callout 1' }),
    ).toHaveValue('Support')
  })

  it('places a Price Label on one click and follows scale precision', async () => {
    const labelBars = series(40).map((bar, index) => {
      const close = 100 + index / 10
      return { ...bar, open: close, high: close + 1, low: close - 1, close }
    })
    const { main, overlay, rerender } = await mountChart(
      <TradingChart data={labelBars} pricePrecision={2} />,
    )
    const context = contexts.get(main)
    const initialCandles = candleWicks(context)
    const labelTexts = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            call.style.fillStyle === lightTheme.crosshairColor,
        )
        .map((call) => String(call.args[0]))

    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Price Label' }),
    )
    fireEvent.pointerDown(overlay, {
      pointerId: 71,
      button: 0,
      clientX: 260,
      clientY: 250,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 71,
      button: 0,
      clientX: 260,
      clientY: 250,
    })
    await waitFor(() => expect(labelTexts()).toHaveLength(1))
    expect(screen.queryByRole('dialog', { name: /annotation/i })).toBeNull()
    expect(candleWicks(context)).toEqual(initialCandles)
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const precisionTwo = labelTexts()[0]!
    expect(precisionTwo).toMatch(/\.\d{2}$/)

    rerender(<TradingChart data={labelBars} pricePrecision={3} />)
    await waitFor(() => expect(labelTexts()[0]).toMatch(/\.\d{3}$/))
    fireEvent.click(screen.getByRole('button', { name: 'Percent scale' }))
    await waitFor(() => expect(labelTexts()[0]).toMatch(/%$/))
    expect(labelTexts()[0]).not.toBe(precisionTwo)
  })

  it('moves, history-restores and layout-restores a Price Label anchor', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Price Label' }),
    )
    fireEvent.pointerDown(overlay, {
      pointerId: 72,
      button: 0,
      clientX: 260,
      clientY: 250,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 72,
      button: 0,
      clientX: 260,
      clientY: 250,
    })
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])
    await waitFor(() => expect(handles()).toHaveLength(1))
    const initialHandle = handles()[0]!
    const priceText = String(
      lastFrame(context).find(
        (call) =>
          call.op === 'fillText' &&
          call.style.fillStyle === lightTheme.crosshairColor,
      )!.args[0],
    )
    const labelLayout = layoutTextAnnotation(priceText)
    const labelBox = lastFrame(context)
      .filter(
        (call) =>
          call.op === 'fillRect' &&
          call.args[2] === labelLayout.width &&
          call.args[3] === labelLayout.height,
      )
      .at(-1)!
    const labelCenter: [number, number] = [
      Number(labelBox.args[0]) + labelLayout.width / 2,
      Number(labelBox.args[1]) + labelLayout.height / 2,
    ]
    dragPlot(overlay, labelCenter, [labelCenter[0] + 18, labelCenter[1] + 12])
    await waitFor(() => expect(handles()[0]).not.toEqual(initialHandle))
    const bodyMovedHandle = handles()[0]!
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()[0]).toEqual(initialHandle))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()[0]).toEqual(bodyMovedHandle))

    const anchorStart = handles()[0]!
    dragPlot(
      overlay,
      [anchorStart[0]!, anchorStart[1]!],
      [anchorStart[0]! + 18, anchorStart[1]! + 12],
    )
    await waitFor(() => expect(handles()[0]).not.toEqual(anchorStart))
    const movedHandle = handles()[0]!
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()[0]).toEqual(bodyMovedHandle))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()[0]).toEqual(movedHandle))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Price Label layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = parseLayoutState(records[0]!.content).drawings[0]!
    expect(saved.type).toBe('priceLabel')
    expect(saved.anchors).toHaveLength(1)

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Price Label layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Price label 1' }),
    ).toBeInTheDocument()
  })

  it('saves Price Notes with or without custom text and restores them', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const priceBars = series(40)
    const { main, overlay, rerender } = await mountChart(
      <TradingChart
        data={priceBars}
        pricePrecision={2}
        layoutStorage={storage}
      />,
    )
    const context = contexts.get(main)
    const selectPriceNote = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
      fireEvent.click(
        await screen.findByRole('menuitemradio', { name: 'Price Note' }),
      )
    }
    const placePriceNoteAnchors = async (firstPointer: number) => {
      fireEvent.pointerDown(overlay, {
        pointerId: firstPointer,
        button: 0,
        clientX: 180,
        clientY: 180,
      })
      fireEvent.pointerUp(overlay, {
        pointerId: firstPointer,
        button: 0,
        clientX: 180,
        clientY: 180,
      })
      fireEvent.pointerMove(overlay, { clientX: 430, clientY: 300 })
      await waitFor(() =>
        expect(
          lastFrame(context).some(
            (call) =>
              call.op === 'fillText' &&
              call.style.fillStyle === lightTheme.crosshairColor,
          ),
        ).toBe(true),
      )
      fireEvent.pointerDown(overlay, {
        pointerId: firstPointer + 1,
        button: 0,
        clientX: 430,
        clientY: 300,
      })
      fireEvent.pointerUp(overlay, {
        pointerId: firstPointer + 1,
        button: 0,
        clientX: 430,
        clientY: 300,
      })
    }
    const noteTexts = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            call.style.fillStyle === lightTheme.crosshairColor,
        )
        .map((call) => String(call.args[0]))

    await selectPriceNote()
    await placePriceNoteAnchors(81)
    const canceled = await screen.findByRole('dialog', { name: 'Price Note' })
    fireEvent.click(within(canceled).getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Price Note' })).toBeNull(),
    )
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    await selectPriceNote()
    await placePriceNoteAnchors(83)
    const emptyNote = await screen.findByRole('dialog', { name: 'Price Note' })
    expect(
      within(emptyNote).getByRole('button', { name: 'Save Price Note' }),
    ).not.toBeDisabled()
    fireEvent.click(
      within(emptyNote).getByRole('button', { name: 'Save Price Note' }),
    )
    await waitFor(() => expect(noteTexts()).toHaveLength(1))

    await selectPriceNote()
    await placePriceNoteAnchors(85)
    const withNote = await screen.findByRole('dialog', { name: 'Price Note' })
    fireEvent.change(
      within(withNote).getByRole('textbox', { name: 'Price Note' }),
      { target: { value: 'Support zone' } },
    )
    fireEvent.click(
      within(withNote).getByRole('button', { name: 'Save Price Note' }),
    )
    await waitFor(() => expect(noteTexts()).toContain('Support zone'))
    rerender(
      <TradingChart
        data={priceBars}
        pricePrecision={3}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => {
      const formattedNotes = noteTexts().filter((text) => /^-?\d/.test(text))
      expect(formattedNotes).toHaveLength(2)
      expect(
        formattedNotes.every((text) => /\.\d{3}$/.test(text)),
        formattedNotes.join(' | '),
      ).toBe(true)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Percent scale' }))
    await waitFor(() =>
      expect(noteTexts().filter((text) => text.endsWith('%'))).toHaveLength(2),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Edit text for Price Note 2' }),
    )
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Text for Price Note 2' }),
      { target: { value: 'Resistance' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save text' }))
    await waitFor(() => expect(noteTexts()).toContain('Resistance'))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(noteTexts()).toContain('Support zone'))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(noteTexts()).toContain('Resistance'))
    fireEvent.click(
      screen.getByRole('button', { name: 'Edit text for Price Note 2' }),
    )
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Text for Price Note 2' }),
      { target: { value: '' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save text' }))
    await waitFor(() => {
      expect(noteTexts()).not.toContain('Resistance')
      expect(noteTexts()).toHaveLength(2)
    })
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Price Note layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const savedNotes = parseLayoutState(records[0]!.content).drawings
    expect(savedNotes).toHaveLength(2)
    expect(savedNotes.every((drawing) => drawing.type === 'priceNote')).toBe(
      true,
    )
    expect(savedNotes[1]?.text).toBe('')
    expect(savedNotes.every((drawing) => drawing.anchors.length === 2)).toBe(
      true,
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Price Note layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('button', { name: 'Edit text for Price Note 2' }),
    ).toBeInTheDocument()
  })

  it('previews, cancels, edits and layout-restores an Arrow line', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const selectArrowLine = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
      fireEvent.click(
        await screen.findByRole('menuitemradio', { name: 'Arrow line' }),
      )
    }
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])
    const drawArrowLine = async (
      start: readonly [number, number],
      tip: readonly [number, number],
      pointerId: number,
    ) => {
      fireEvent.pointerDown(overlay, {
        pointerId,
        button: 0,
        clientX: start[0],
        clientY: start[1],
      })
      fireEvent.pointerUp(overlay, {
        pointerId,
        button: 0,
        clientX: start[0],
        clientY: start[1],
      })
      fireEvent.pointerMove(overlay, { clientX: tip[0], clientY: tip[1] })
      await waitFor(() =>
        expect(
          lastFrame(context).some(
            (call) =>
              call.op === 'stroke' &&
              call.style.strokeStyle === lightTheme.crosshairColor,
          ),
        ).toBe(true),
      )
      fireEvent.pointerDown(overlay, {
        pointerId: pointerId + 1,
        button: 0,
        clientX: tip[0],
        clientY: tip[1],
      })
      fireEvent.pointerUp(overlay, {
        pointerId: pointerId + 1,
        button: 0,
        clientX: tip[0],
        clientY: tip[1],
      })
    }

    await selectArrowLine()
    fireEvent.pointerDown(overlay, {
      pointerId: 91,
      button: 0,
      clientX: 180,
      clientY: 180,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 91,
      button: 0,
      clientX: 180,
      clientY: 180,
    })
    const stage = screen.getByRole('img', { name: /chart with 40 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    await selectArrowLine()
    fireEvent.pointerDown(overlay, {
      pointerId: 93,
      button: 0,
      clientX: 180,
      clientY: 180,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 93,
      button: 0,
      clientX: 180,
      clientY: 180,
    })
    fireEvent.pointerDown(overlay, {
      pointerId: 94,
      button: 0,
      clientX: 181,
      clientY: 180,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 94,
      button: 0,
      clientX: 181,
      clientY: 180,
    })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    await selectArrowLine()
    await drawArrowLine([180, 180], [420, 300], 95)
    await waitFor(() => expect(handles()).toHaveLength(2))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Arrow line 1' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    const original = handles()
    const middle: [number, number] = [
      (original[0]![0]! + original[1]![0]!) / 2,
      (original[0]![1]! + original[1]![1]!) / 2,
    ]
    dragPlot(overlay, middle, [middle[0] + 20, middle[1] + 12])
    await waitFor(() => expect(handles()).not.toEqual(original))
    const moved = handles()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(original))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(moved))

    const beforeTipMove = handles()
    dragPlot(
      overlay,
      [beforeTipMove[1]![0]!, beforeTipMove[1]![1]!],
      [beforeTipMove[1]![0]! + 20, beforeTipMove[1]![1]! - 10],
    )
    await waitFor(() => expect(handles()[1]).not.toEqual(beforeTipMove[1]))
    const tipMoved = handles()
    expect(tipMoved[0]).toEqual(beforeTipMove[0])
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(beforeTipMove))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(tipMoved))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Arrow line layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = parseLayoutState(records[0]!.content).drawings[0]!
    expect(saved.type).toBe('arrowLine')
    expect(saved.anchors).toHaveLength(2)

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Arrow line layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Arrow line 1' }),
    ).toBeInTheDocument()
  })

  it('adds Polyline vertices, previews, supports vertex/body history and restores layout', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const polylineBars = series(40)
    const { main, overlay, rerender } = await mountChart(
      <TradingChart
        symbol="DEMO"
        data={polylineBars}
        layoutStorage={storage}
      />,
    )
    const context = contexts.get(main)
    const stage = screen.getByRole('img', { name: /chart with 40 bars/ })
    const selectPolyline = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
      const dialog = await screen.findByRole('dialog', { name: 'Quick search' })
      fireEvent.change(
        within(dialog).getByRole('searchbox', {
          name: 'Search drawings, settings and functions',
        }),
        { target: { value: 'polyline' } },
      )
      fireEvent.click(await screen.findByRole('option', { name: 'Polyline' }))
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Quick search' }),
        ).toBeNull(),
      )
    }
    const clickPoint = (
      pointerId: number,
      point: readonly [number, number],
    ) => {
      fireEvent.pointerDown(overlay, {
        pointerId,
        pointerType: 'mouse',
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        pointerId,
        pointerType: 'mouse',
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])

    await selectPolyline()
    clickPoint(111, [160, 160])
    fireEvent.keyDown(stage, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await selectPolyline()
    clickPoint(113, [160, 160])
    fireEvent.keyDown(stage, { key: 'Enter' })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    await selectPolyline()
    clickPoint(115, [160, 160])
    clickPoint(116, [300, 250])
    fireEvent.pointerMove(overlay, {
      pointerId: 117,
      pointerType: 'mouse',
      clientX: 460,
      clientY: 330,
    })
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        ),
      ).toBe(true),
    )
    clickPoint(118, [460, 330])
    fireEvent.keyDown(stage, { key: 'Enter' })
    await waitFor(() => expect(handles()).toHaveLength(3))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Polyline 1' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    const original = handles()
    const endpoint = original[2]!
    dragPlot(
      overlay,
      [endpoint[0]!, endpoint[1]!],
      [endpoint[0]! + 18, endpoint[1]! - 12],
    )
    await waitFor(() => expect(handles()[2]).not.toEqual(endpoint))
    const endpointMoved = handles()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(original))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(endpointMoved))

    const beforeMiddleMove = handles()
    const middleVertex = beforeMiddleMove[1]!
    dragPlot(
      overlay,
      [middleVertex[0]!, middleVertex[1]!],
      [middleVertex[0]! - 16, middleVertex[1]! + 14],
    )
    await waitFor(() => expect(handles()[1]).not.toEqual(middleVertex))
    const middleMoved = handles()
    expect(middleMoved[0]).toEqual(beforeMiddleMove[0])
    expect(middleMoved[2]).toEqual(beforeMiddleMove[2])
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(beforeMiddleMove))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(middleMoved))

    const beforeBodyMove = handles()
    const middle: [number, number] = [
      (beforeBodyMove[0]![0]! + beforeBodyMove[1]![0]!) / 2,
      (beforeBodyMove[0]![1]! + beforeBodyMove[1]![1]!) / 2,
    ]
    dragPlot(overlay, middle, [middle[0] + 24, middle[1] + 16])
    await waitFor(() => expect(handles()).not.toEqual(beforeBodyMove))
    const bodyMoved = handles()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(beforeBodyMove))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(bodyMoved))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Polyline layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = parseLayoutState(records[0]!.content).drawings[0]!
    expect(saved.type).toBe('polyline')
    expect(saved.anchors).toHaveLength(3)

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Polyline layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Polyline 1' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    rerender(
      <TradingChart
        symbol="ACME"
        data={polylineBars}
        layoutStorage={storage}
      />,
    )
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
      expect(screen.getByRole('button', { name: 'Redo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
    })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('finishes Polylines with mouse double-click and touch double-tap without duplicate vertices', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const selectPolyline = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
      const dialog = await screen.findByRole('dialog', { name: 'Quick search' })
      fireEvent.change(
        within(dialog).getByRole('searchbox', {
          name: 'Search drawings, settings and functions',
        }),
        { target: { value: 'polyline' } },
      )
      fireEvent.click(await screen.findByRole('option', { name: 'Polyline' }))
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Quick search' }),
        ).toBeNull(),
      )
    }
    const tap = (
      pointerId: number,
      pointerType: 'mouse' | 'touch',
      point: readonly [number, number],
      detail = 1,
    ) => {
      fireEvent.pointerDown(overlay, {
        pointerId,
        pointerType,
        button: 0,
        detail,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        pointerId,
        pointerType,
        button: 0,
        detail,
        clientX: point[0],
        clientY: point[1],
      })
    }
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])

    await selectPolyline()
    tap(121, 'mouse', [180, 180])
    tap(122, 'mouse', [320, 270])
    tap(123, 'mouse', [320, 270], 1)
    tap(124, 'mouse', [320, 270], 2)
    fireEvent.doubleClick(overlay, {
      clientX: 320,
      clientY: 270,
      detail: 2,
    })
    await waitFor(() => expect(handles()).toHaveLength(2))
    expect(
      screen.getByRole('button', { name: 'Trend line' }),
    ).not.toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(
      screen.getByRole('button', { name: 'Stay in drawing mode' }),
    )
    await selectPolyline()
    tap(125, 'touch', [190, 340])
    tap(126, 'touch', [360, 240])
    tap(127, 'touch', [360, 240])
    await waitFor(() => expect(handles()).toHaveLength(2))
    expect(screen.getByRole('button', { name: 'Trend line' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Polyline 2' }),
    ).toBeInTheDocument()
  })

  it('previews, edits and layout-restores a three-anchor Curve', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const curveBars = series(40)
    const { main, overlay, rerender } = await mountChart(
      <TradingChart symbol="DEMO" data={curveBars} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const stage = screen.getByRole('img', { name: /chart with 40 bars/ })
    const selectCurve = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
      const dialog = await screen.findByRole('dialog', { name: 'Quick search' })
      fireEvent.change(
        within(dialog).getByRole('searchbox', {
          name: 'Search drawings, settings and functions',
        }),
        { target: { value: 'curve' } },
      )
      fireEvent.click(await screen.findByRole('option', { name: 'Curve' }))
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Quick search' }),
        ).toBeNull(),
      )
    }
    const clickPoint = (
      pointerId: number,
      point: readonly [number, number],
    ) => {
      fireEvent.pointerDown(overlay, {
        pointerId,
        pointerType: 'mouse',
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        pointerId,
        pointerType: 'mouse',
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])

    await selectCurve()
    clickPoint(151, [160, 160])
    clickPoint(152, [340, 220])
    fireEvent.keyDown(stage, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    await selectCurve()
    clickPoint(153, [160, 160])
    fireEvent.pointerMove(overlay, {
      pointerId: 154,
      pointerType: 'mouse',
      clientX: 360,
      clientY: 220,
    })
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        ),
      ).toBe(true),
    )
    clickPoint(155, [360, 220])
    fireEvent.pointerMove(overlay, {
      pointerId: 156,
      pointerType: 'mouse',
      clientX: 280,
      clientY: 350,
    })
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        ),
      ).toBe(true),
    )
    clickPoint(157, [280, 350])
    await waitFor(() => expect(handles()).toHaveLength(3))
    expect(
      screen.getByRole('button', { name: 'Trend line' }),
    ).not.toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Curve 1' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    const original = handles()
    for (const anchorIndex of [0, 1, 2]) {
      const before = handles()
      const point = before[anchorIndex]!
      dragPlot(
        overlay,
        [point[0]!, point[1]!],
        [point[0]! + 16, point[1]! + (anchorIndex === 2 ? -14 : 12)],
      )
      await waitFor(() => expect(handles()[anchorIndex]).not.toEqual(point))
      const moved = handles()
      for (let index = 0; index < before.length; index++)
        if (index !== anchorIndex) expect(moved[index]).toEqual(before[index])
      fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
      await waitFor(() => expect(handles()).toEqual(before))
      fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
      await waitFor(() => expect(handles()).toEqual(moved))
    }
    const beforeBodyMove = handles()
    const bodyPoint = quadraticCurvePointsFor(
      { x: beforeBodyMove[0]![0]!, y: beforeBodyMove[0]![1]! },
      { x: beforeBodyMove[2]![0]!, y: beforeBodyMove[2]![1]! },
      { x: beforeBodyMove[1]![0]!, y: beforeBodyMove[1]![1]! },
    )![16]!
    const middle: [number, number] = [bodyPoint.x, bodyPoint.y]
    dragPlot(overlay, middle, [middle[0] + 24, middle[1] + 16])
    await waitFor(() => expect(handles()).not.toEqual(beforeBodyMove))
    const bodyMoved = handles()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(beforeBodyMove))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(bodyMoved))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Curve layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = parseLayoutState(records[0]!.content).drawings[0]!
    expect(saved.type).toBe('curve')
    expect(saved.anchors).toHaveLength(3)

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Curve layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Curve 1' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    rerender(
      <TradingChart symbol="ACME" data={curveBars} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Stay in drawing mode' }),
    )
    await selectCurve()
    clickPoint(161, [160, 160])
    clickPoint(162, [360, 220])
    clickPoint(163, [280, 350])
    await waitFor(() => expect(handles()).toHaveLength(3))
    expect(screen.getByRole('button', { name: 'Trend line' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(original).toHaveLength(3)
  })

  it('previews, edits and layout-restores a four-anchor Double Curve', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const doubleCurveBars = series(40)
    const { main, overlay, rerender } = await mountChart(
      <TradingChart
        symbol="DEMO"
        data={doubleCurveBars}
        layoutStorage={storage}
      />,
    )
    const context = contexts.get(main)
    const stage = screen.getByRole('img', { name: /chart with 40 bars/ })
    const selectDoubleCurve = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
      const dialog = await screen.findByRole('dialog', { name: 'Quick search' })
      fireEvent.change(
        within(dialog).getByRole('searchbox', {
          name: 'Search drawings, settings and functions',
        }),
        { target: { value: 'double curve' } },
      )
      fireEvent.click(
        await screen.findByRole('option', { name: 'Double Curve' }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Quick search' }),
        ).toBeNull(),
      )
    }
    const clickPoint = (
      pointerId: number,
      point: readonly [number, number],
    ) => {
      fireEvent.pointerDown(overlay, {
        pointerId,
        pointerType: 'mouse',
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        pointerId,
        pointerType: 'mouse',
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])
    const previewStroke = () =>
      lastFrame(context).some(
        (call) =>
          call.op === 'stroke' &&
          call.style.strokeStyle === lightTheme.crosshairColor,
      )

    await selectDoubleCurve()
    clickPoint(171, [160, 160])
    clickPoint(172, [460, 220])
    clickPoint(173, [330, 330])
    fireEvent.pointerMove(overlay, {
      pointerId: 174,
      pointerType: 'mouse',
      clientX: 350,
      clientY: 120,
    })
    await waitFor(() => expect(previewStroke()).toBe(true))
    fireEvent.keyDown(stage, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    await selectDoubleCurve()
    fireEvent.click(
      screen.getByRole('button', { name: 'Stay in drawing mode' }),
    )
    clickPoint(175, [160, 160])
    clickPoint(176, [460, 220])
    clickPoint(177, [330, 330])
    fireEvent.pointerMove(overlay, {
      pointerId: 178,
      pointerType: 'mouse',
      clientX: 350,
      clientY: 120,
    })
    await waitFor(() => expect(previewStroke()).toBe(true))
    clickPoint(179, [350, 120])
    await waitFor(() => expect(handles()).toHaveLength(4))
    expect(screen.getByRole('button', { name: 'Trend line' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Stay in drawing mode' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cursor' }))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Double Curve 1' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    for (const anchorIndex of [0, 1, 2, 3]) {
      const before = handles()
      const point = before[anchorIndex]!
      dragPlot(
        overlay,
        [point[0]!, point[1]!],
        [point[0]! + 16, point[1]! + (anchorIndex % 2 === 0 ? 12 : -12)],
      )
      await waitFor(() => expect(handles()[anchorIndex]).not.toEqual(point))
      const moved = handles()
      for (let index = 0; index < before.length; index++)
        if (index !== anchorIndex) expect(moved[index]).toEqual(before[index])
      fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
      await waitFor(() => expect(handles()).toEqual(before))
      fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
      await waitFor(() => expect(handles()).toEqual(moved))
    }
    const beforeBodyMove = handles()
    const bodyPoint = quadraticCurvePointsFor(
      { x: beforeBodyMove[0]![0]!, y: beforeBodyMove[0]![1]! },
      { x: beforeBodyMove[2]![0]!, y: beforeBodyMove[2]![1]! },
      { x: beforeBodyMove[1]![0]!, y: beforeBodyMove[1]![1]! },
    )![16]!
    dragPlot(
      overlay,
      [bodyPoint.x, bodyPoint.y],
      [bodyPoint.x + 24, bodyPoint.y + 16],
    )
    await waitFor(() => expect(handles()).not.toEqual(beforeBodyMove))
    const bodyMoved = handles()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(beforeBodyMove))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(bodyMoved))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Double Curve layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = parseLayoutState(records[0]!.content).drawings[0]!
    expect(saved.type).toBe('doubleCurve')
    expect(saved.anchors).toHaveLength(4)
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Double Curve layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Double Curve 1' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    rerender(
      <TradingChart
        symbol="ACME"
        data={doubleCurveBars}
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('edits a line drawing color, width and pattern with history and layout restore', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const selectTrendLine = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
      fireEvent.click(
        await screen.findByRole('menuitemradio', { name: 'Trend line' }),
      )
    }
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])
    const hasLineStroke = (color: string, width: number, lineDash: string) =>
      lastFrame(context).some(
        (call) =>
          call.op === 'stroke' &&
          call.style.strokeStyle === color &&
          call.style.lineWidth === width &&
          Array.isArray(call.style.lineDash) &&
          call.style.lineDash.join(',') === lineDash,
      )

    await selectTrendLine()
    fireEvent.pointerDown(overlay, {
      pointerId: 181,
      button: 0,
      clientX: 220,
      clientY: 200,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 181,
      button: 0,
      clientX: 220,
      clientY: 200,
    })
    fireEvent.pointerMove(overlay, { clientX: 440, clientY: 300 })
    fireEvent.pointerDown(overlay, {
      pointerId: 182,
      button: 0,
      clientX: 440,
      clientY: 300,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 182,
      button: 0,
      clientX: 440,
      clientY: 300,
    })
    await waitFor(() => expect(handles()).toHaveLength(2))
    const originalHandles = handles()
    expect(hasLineStroke(lightTheme.crosshairColor, 1.5, '')).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Settings for Trend line 1' }),
    )
    fireEvent.change(screen.getByLabelText('Line color for Trend line 1'), {
      target: { value: '#ab12cd' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Line width for Trend line 1' }),
      { target: { value: '3' } },
    )
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Line pattern for Trend line 1' }),
      { target: { value: 'dotted' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    expect(handles()).toEqual(originalHandles)
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    await waitFor(() => expect(hasLineStroke('#ab12cd', 3, '1,3')).toBe(true))

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() =>
      expect(hasLineStroke(lightTheme.crosshairColor, 1.5, '')).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(hasLineStroke('#ab12cd', 3, '1,3')).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Styled line layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings[0]?.style).toEqual({
      color: '#ab12cd',
      lineWidth: 3,
      lineStyle: 'dotted',
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Styled line layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(hasLineStroke('#ab12cd', 3, '1,3')).toBe(true))
  })

  it('applies and resets same-tool line defaults without changing existing drawings', async () => {
    const { main, overlay, unmount } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const hasLineStroke = (color: string, width: number, lineDash: string) =>
      lastFrame(context).some(
        (call) =>
          call.op === 'stroke' &&
          call.style.strokeStyle === color &&
          call.style.lineWidth === width &&
          Array.isArray(call.style.lineDash) &&
          call.style.lineDash.join(',') === lineDash,
      )
    const drawLine = async (
      tool: 'Trend line' | 'Ray',
      pointerId: number,
      start: readonly [number, number],
    ) => {
      fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
      fireEvent.click(await screen.findByRole('menuitemradio', { name: tool }))
      for (const [index, point] of [
        start,
        [start[0] + 180, start[1] + 70] as const,
      ].entries()) {
        fireEvent.pointerDown(overlay, {
          pointerId: pointerId + index,
          button: 0,
          clientX: point[0],
          clientY: point[1],
        })
        fireEvent.pointerUp(overlay, {
          pointerId: pointerId + index,
          button: 0,
          clientX: point[0],
          clientY: point[1],
        })
      }
    }
    const openSettings = async (name: string) => {
      fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
      fireEvent.click(
        await screen.findByRole('button', { name: `Settings for ${name}` }),
      )
    }
    const closeTree = () => {
      fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
        key: 'Escape',
      })
    }

    await drawLine('Trend line', 901, [180, 160])
    await waitFor(() =>
      expect(hasLineStroke(lightTheme.crosshairColor, 1.5, '')).toBe(true),
    )
    await openSettings('Trend line 1')
    fireEvent.change(screen.getByLabelText('Line color for Trend line 1'), {
      target: { value: '#2468ac' },
    })
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Line width for Trend line 1' }),
      { target: { value: '2.5' } },
    )
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Line pattern for Trend line 1' }),
      { target: { value: 'dashed' } },
    )
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Use this style for future Trend line drawings',
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
    closeTree()
    await waitFor(() => expect(hasLineStroke('#2468ac', 2.5, '6,4')).toBe(true))

    await drawLine('Trend line', 911, [210, 200])
    await waitFor(() =>
      expect(
        lastFrame(context).filter(
          (call) =>
            call.op === 'stroke' &&
            call.style.strokeStyle === '#2468ac' &&
            call.style.lineWidth === 2.5 &&
            Array.isArray(call.style.lineDash) &&
            call.style.lineDash.join(',') === '6,4',
        ),
      ).toHaveLength(2),
    )

    await drawLine('Ray', 921, [250, 240])
    await waitFor(() =>
      expect(hasLineStroke(lightTheme.crosshairColor, 1.5, '')).toBe(true),
    )

    await openSettings('Trend line 1')
    fireEvent.click(
      screen.getAllByRole('button', {
        name: 'Reset default for Trend line',
      })[0]!,
    )
    closeTree()
    await drawLine('Trend line', 931, [280, 180])
    await waitFor(() =>
      expect(
        lastFrame(context).filter(
          (call) =>
            call.op === 'stroke' &&
            call.style.strokeStyle === lightTheme.crosshairColor &&
            call.style.lineWidth === 1.5 &&
            Array.isArray(call.style.lineDash) &&
            call.style.lineDash.length === 0,
        ).length,
      ).toBeGreaterThanOrEqual(1),
    )
    await waitFor(() => expect(hasLineStroke('#2468ac', 2.5, '6,4')).toBe(true))

    unmount()
    const remounted = await mountChart(<TradingChart data={series(40)} />)
    const remountedContext = contexts.get(remounted.main)
    const remountedOverlay = remounted.overlay
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Trend line' }),
    )
    for (const [index, point] of [
      [180, 160],
      [360, 230],
    ].entries()) {
      fireEvent.pointerDown(remountedOverlay, {
        pointerId: 941 + index,
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(remountedOverlay, {
        pointerId: 941 + index,
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }
    await waitFor(() =>
      expect(
        lastFrame(remountedContext).some(
          (call) =>
            call.op === 'stroke' &&
            call.style.strokeStyle === lightTheme.crosshairColor &&
            call.style.lineWidth === 1.5 &&
            Array.isArray(call.style.lineDash) &&
            call.style.lineDash.length === 0,
        ),
      ).toBe(true),
    )
  })

  it('saves distinct line-tool defaults with chart layouts and restores legacy defaults as empty', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const matchingLineStrokes = (color: string, width: number, dash: string) =>
      lastFrame(context).filter(
        (call) =>
          call.op === 'stroke' &&
          call.style.strokeStyle === color &&
          call.style.lineWidth === width &&
          Array.isArray(call.style.lineDash) &&
          call.style.lineDash.join(',') === dash,
      )
    const drawTrendLine = async (pointerId: number) => {
      fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
      fireEvent.click(
        await screen.findByRole('menuitemradio', { name: 'Trend line' }),
      )
      for (const [index, point] of [
        [180, 120],
        [380, 260],
      ].entries()) {
        fireEvent.pointerDown(overlay, {
          pointerId: pointerId + index,
          button: 0,
          clientX: point[0],
          clientY: point[1],
        })
        fireEvent.pointerUp(overlay, {
          pointerId: pointerId + index,
          button: 0,
          clientX: point[0],
          clientY: point[1],
        })
      }
    }
    const setDefault = async (
      drawingName: string,
      color: string,
      width: string,
      pattern: 'dashed' | 'dotted',
    ) => {
      fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
      fireEvent.click(
        await screen.findByRole('button', {
          name: `Settings for ${drawingName}`,
        }),
      )
      fireEvent.change(screen.getByLabelText(`Line color for ${drawingName}`), {
        target: { value: color },
      })
      fireEvent.change(
        screen.getByRole('spinbutton', {
          name: `Line width for ${drawingName}`,
        }),
        { target: { value: width } },
      )
      fireEvent.change(
        screen.getByRole('combobox', {
          name: `Line pattern for ${drawingName}`,
        }),
        { target: { value: pattern } },
      )
      fireEvent.click(
        screen.getByRole('checkbox', {
          name: 'Use this style for future Trend line drawings',
        }),
      )
      fireEvent.click(screen.getByRole('button', { name: 'Save style' }))
      fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
        key: 'Escape',
      })
    }
    const saveLayout = async (name: string, saveAsNew: boolean) => {
      fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
      fireEvent.change(
        await screen.findByRole('textbox', { name: 'Layout name' }),
        {
          target: { value: name },
        },
      )
      fireEvent.click(
        screen.getByRole('button', {
          name: saveAsNew ? 'Save as new' : 'Save layout',
        }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Save chart layout' }),
        ).toBeNull(),
      )
    }
    const loadLayout = async (
      name: string,
      expectedStyle?: { color: string; lineWidth: number; lineStyle: string },
    ) => {
      fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
      fireEvent.click(
        await screen.findByRole('button', { name: `Load layout ${name}` }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Chart layouts' }),
        ).toBeNull(),
      )
      fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
      await screen.findByRole('treeitem', { name: 'Trend line 1' })
      if (expectedStyle) {
        const dash =
          expectedStyle.lineStyle === 'dashed'
            ? '6,4'
            : expectedStyle.lineStyle === 'dotted'
              ? '1,3'
              : ''
        await waitFor(() =>
          expect(
            matchingLineStrokes(
              expectedStyle.color,
              expectedStyle.lineWidth,
              dash,
            ).length,
          ).toBeGreaterThan(0),
        )
      }
      fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
        key: 'Escape',
      })
    }
    await drawTrendLine(981)
    await setDefault('Trend line 1', '#13579b', '2', 'dashed')
    await saveLayout('Style defaults A', false)
    await setDefault('Trend line 1', '#b24680', '3.5', 'dotted')
    await saveLayout('Style defaults B', true)
    expect(records).toHaveLength(2)
    expect(
      parseLayoutState(records[0]!.content).drawingStyleDefaults?.trendLine,
    ).toEqual({ color: '#13579b', lineWidth: 2, lineStyle: 'dashed' })
    expect(
      parseLayoutState(records[1]!.content).drawingStyleDefaults?.trendLine,
    ).toEqual({ color: '#b24680', lineWidth: 3.5, lineStyle: 'dotted' })
    expect(parseLayoutState(records[1]!.content).drawings[0]?.style).toEqual({
      color: '#b24680',
      lineWidth: 3.5,
      lineStyle: 'dotted',
    })

    await loadLayout('Style defaults A', {
      color: '#13579b',
      lineWidth: 2,
      lineStyle: 'dashed',
    })
    await saveLayout('Defaults A restored', true)
    const restoredLayoutA = parseLayoutState(records[2]!.content)
    expect(restoredLayoutA.drawings).toHaveLength(1)
    expect(restoredLayoutA.drawings[0]?.style).toEqual({
      color: '#13579b',
      lineWidth: 2,
      lineStyle: 'dashed',
    })
    expect(restoredLayoutA.drawingStyleDefaults?.trendLine).toEqual({
      color: '#13579b',
      lineWidth: 2,
      lineStyle: 'dashed',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      screen.getByRole('button', { name: 'Reset default for Trend line' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    await saveLayout('Defaults A reset', true)
    const resetLayoutA = parseLayoutState(records[3]!.content)
    expect(resetLayoutA.drawingStyleDefaults).toBeUndefined()
    expect(resetLayoutA.drawings[0]?.style).toEqual({
      color: '#13579b',
      lineWidth: 2,
      lineStyle: 'dashed',
    })

    await loadLayout('Style defaults B', {
      color: '#b24680',
      lineWidth: 3.5,
      lineStyle: 'dotted',
    })
    await saveLayout('Defaults B restored', true)
    const restoredLayoutB = parseLayoutState(records[4]!.content)
    expect(restoredLayoutB.drawings).toHaveLength(1)
    expect(restoredLayoutB.drawings[0]?.style).toEqual({
      color: '#b24680',
      lineWidth: 3.5,
      lineStyle: 'dotted',
    })
    expect(restoredLayoutB.drawingStyleDefaults?.trendLine).toEqual({
      color: '#b24680',
      lineWidth: 3.5,
      lineStyle: 'dotted',
    })
    const legacyContent = JSON.parse(records[0]!.content) as Record<
      string,
      unknown
    >
    delete legacyContent.drawingStyleDefaults
    await storage.save({
      id: 'legacy-style-defaults',
      name: 'Legacy style defaults',
      updatedAt: Date.now(),
      content: JSON.stringify(legacyContent),
    })
    await loadLayout('Legacy style defaults', {
      color: '#13579b',
      lineWidth: 2,
      lineStyle: 'dashed',
    })
    await saveLayout('Legacy defaults restored', true)
    expect(
      parseLayoutState(records[6]!.content).drawingStyleDefaults,
    ).toBeUndefined()
  })

  it('applies Off, Weak and Strong Magnet modes to drawing anchors but not body moves', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        )
        .map(
          (call) =>
            [Number(call.args[0]) + 3, Number(call.args[1]) + 3] as const,
        )
    const setMagnetMode = async (
      name: 'Off' | 'Weak Magnet' | 'Strong Magnet',
    ) => {
      const button = screen.getByRole('button', { name: /^Magnet mode:/ })
      fireEvent.click(button)
      fireEvent.click(await screen.findByRole('menuitemradio', { name }))
      await waitFor(() =>
        expect(button).toHaveAccessibleName(`Magnet mode: ${name}`),
      )
    }
    const saveLayout = async (name: string, saveAsNew: boolean) => {
      fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
      fireEvent.change(
        await screen.findByRole('textbox', { name: 'Layout name' }),
        { target: { value: name } },
      )
      fireEvent.click(
        screen.getByRole('button', {
          name: saveAsNew ? 'Save as new' : 'Save layout',
        }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Save chart layout' }),
        ).toBeNull(),
      )
    }
    const loadLayout = async (
      name: string,
      magnetMode: 'Off' | 'Weak Magnet' | 'Strong Magnet',
    ) => {
      fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
      fireEvent.click(
        await screen.findByRole('button', { name: `Load layout ${name}` }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Chart layouts' }),
        ).toBeNull(),
      )
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: /^Magnet mode:/ }),
        ).toHaveAccessibleName(`Magnet mode: ${magnetMode}`),
      )
    }
    const drawLine = async (
      pointerId: number,
      points: readonly [readonly [number, number], readonly [number, number]],
    ) => {
      fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
      fireEvent.click(
        await screen.findByRole('menuitemradio', { name: 'Trend line' }),
      )
      for (const [index, point] of points.entries()) {
        fireEvent.pointerDown(overlay, {
          pointerId: pointerId + index,
          button: 0,
          clientX: point[0],
          clientY: point[1],
        })
        fireEvent.pointerUp(overlay, {
          pointerId: pointerId + index,
          button: 0,
          clientX: point[0],
          clientY: point[1],
        })
      }
    }

    await setMagnetMode('Weak Magnet')
    await drawLine(951, [
      [180, 0],
      [360, 0],
    ])
    await waitFor(() => expect(handles()).toHaveLength(2))
    const weakHandle = handles()[0]!
    dragPlot(overlay, weakHandle, [weakHandle[0], weakHandle[1] + 100])
    await waitFor(() => expect(handles()[0]).not.toEqual(weakHandle))
    await setMagnetMode('Off')
    await drawLine(961, [
      [220, 0],
      [400, 0],
    ])
    await waitFor(() => expect(handles()).toHaveLength(2))
    const offHandle = handles()[0]!
    dragPlot(overlay, offHandle, [offHandle[0], offHandle[1] + 100])
    await waitFor(() => expect(handles()[0]).not.toEqual(offHandle))
    await setMagnetMode('Strong Magnet')
    await drawLine(971, [
      [260, 0],
      [440, 0],
    ])
    await waitFor(() => expect(handles()).toHaveLength(2))
    const strongHandle = handles()[0]!
    dragPlot(overlay, strongHandle, [strongHandle[0], PLOT_HEIGHT / 2])
    await waitFor(() => expect(handles()[0]).not.toEqual(strongHandle))
    const strongHandles = handles()

    await saveLayout('Strong mode', false)
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).magnetMode).toBe('strong')
    const magnetLines = parseLayoutState(records[0]!.content).drawings
    expect(magnetLines).toHaveLength(3)
    const [weak, off, strong] = magnetLines
    const ohlc = [99, 100, 101]
    expect(weak!.anchors.every((anchor) => !ohlc.includes(anchor.price))).toBe(
      true,
    )
    expect(strong!.anchors.every((anchor) => ohlc.includes(anchor.price))).toBe(
      true,
    )
    expect(off!.anchors.every((anchor) => !ohlc.includes(anchor.price))).toBe(
      true,
    )
    expect(weak!.style.color).toBe(lightTheme.crosshairColor)
    const handlesBeforeModeChange = handles()
    const undoBeforeModeChange = screen
      .getByRole('button', { name: 'Undo' })
      .getAttribute('aria-disabled')
    const redoBeforeModeChange = screen
      .getByRole('button', { name: 'Redo' })
      .getAttribute('aria-disabled')
    await setMagnetMode('Off')
    expect(handles()).toEqual(handlesBeforeModeChange)
    expect(
      screen
        .getByRole('button', { name: 'Undo' })
        .getAttribute('aria-disabled'),
    ).toBe(undoBeforeModeChange)
    expect(
      screen
        .getByRole('button', { name: 'Redo' })
        .getAttribute('aria-disabled'),
    ).toBe(redoBeforeModeChange)
    await setMagnetMode('Weak Magnet')
    await saveLayout('Weak mode', true)
    expect(parseLayoutState(records[1]!.content).magnetMode).toBe('weak')
    await setMagnetMode('Off')
    await loadLayout('Strong mode', 'Strong Magnet')
    await loadLayout('Weak mode', 'Weak Magnet')

    const legacyLayout = JSON.parse(records[0]!.content) as Record<
      string,
      unknown
    >
    delete legacyLayout.magnetMode
    await storage.save({
      id: 'legacy-magnet-mode',
      name: 'Legacy Magnet mode',
      updatedAt: Date.now(),
      content: JSON.stringify(legacyLayout),
    })
    await loadLayout('Legacy Magnet mode', 'Off')

    const bodyStart: readonly [number, number] = [
      (strongHandles[0]![0] + strongHandles[1]![0]) / 2,
      (strongHandles[0]![1] + strongHandles[1]![1]) / 2,
    ]
    dragPlot(overlay, bodyStart, [bodyStart[0], bodyStart[1] + 50])
    await waitFor(() => {
      const deltas = handles().map(
        (point, index) => point[1] - strongHandles[index]![1],
      )
      expect(deltas[0]).toBeCloseTo(50)
      expect(deltas[1]).toBeCloseTo(50)
    })
  })

  it('saves Stay in drawing mode with layouts without saving the active tool', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const stay = screen.getByRole('button', { name: 'Stay in drawing mode' })
    const setStay = async (enabled: boolean) => {
      if (stay.getAttribute('aria-pressed') !== String(enabled))
        fireEvent.click(stay)
      await waitFor(() =>
        expect(stay).toHaveAttribute('aria-pressed', String(enabled)),
      )
    }
    const chooseTrendLine = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
      fireEvent.click(
        await screen.findByRole('menuitemradio', { name: 'Trend line' }),
      )
    }
    const drawTrendLine = async (pointerId: number) => {
      for (const [index, point] of [
        [170, 125],
        [420, 285],
      ].entries()) {
        fireEvent.pointerDown(overlay, {
          pointerId: pointerId + index,
          button: 0,
          clientX: point[0],
          clientY: point[1],
        })
        fireEvent.pointerUp(overlay, {
          pointerId: pointerId + index,
          button: 0,
          clientX: point[0],
          clientY: point[1],
        })
      }
    }
    const saveLayout = async (name: string, saveAsNew: boolean) => {
      fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
      fireEvent.change(
        await screen.findByRole('textbox', { name: 'Layout name' }),
        { target: { value: name } },
      )
      fireEvent.click(
        screen.getByRole('button', {
          name: saveAsNew ? 'Save as new' : 'Save layout',
        }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Save chart layout' }),
        ).toBeNull(),
      )
    }
    const loadLayout = async (name: string, enabled: boolean) => {
      fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
      fireEvent.click(
        await screen.findByRole('button', { name: `Load layout ${name}` }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Chart layouts' }),
        ).toBeNull(),
      )
      await waitFor(() => {
        expect(stay).toHaveAttribute('aria-pressed', String(enabled))
        expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
          'aria-pressed',
          'true',
        )
      })
    }

    await setStay(true)
    await chooseTrendLine()
    await drawTrendLine(1201)
    expect(screen.getByRole('button', { name: 'Trend line' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await saveLayout('Stay enabled', false)
    expect(parseLayoutState(records[0]!.content).stayInDrawingMode).toBe(true)

    const undoBeforeToggle = screen
      .getByRole('button', { name: 'Undo' })
      .getAttribute('aria-disabled')
    const redoBeforeToggle = screen
      .getByRole('button', { name: 'Redo' })
      .getAttribute('aria-disabled')
    await setStay(false)
    expect(
      screen
        .getByRole('button', { name: 'Undo' })
        .getAttribute('aria-disabled'),
    ).toBe(undoBeforeToggle)
    expect(
      screen
        .getByRole('button', { name: 'Redo' })
        .getAttribute('aria-disabled'),
    ).toBe(redoBeforeToggle)
    fireEvent.click(screen.getByRole('button', { name: 'Cursor' }))
    await saveLayout('Stay disabled', true)
    const enabledState = parseLayoutState(records[0]!.content)
    const disabledState = parseLayoutState(records[1]!.content)
    expect(disabledState.stayInDrawingMode).toBe(false)
    expect(disabledState.drawings).toEqual(enabledState.drawings)

    await loadLayout('Stay enabled', true)
    await chooseTrendLine()
    await drawTrendLine(1211)
    expect(screen.getByRole('button', { name: 'Trend line' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await loadLayout('Stay disabled', false)
    await chooseTrendLine()
    await drawTrendLine(1221)
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    const legacy = JSON.parse(records[0]!.content) as Record<string, unknown>
    delete legacy.stayInDrawingMode
    await storage.save({
      id: 'legacy-stay-mode',
      name: 'Legacy Stay mode',
      updatedAt: Date.now(),
      content: JSON.stringify(legacy),
    })
    await loadLayout('Legacy Stay mode', false)
  })

  it('pins a Measure drag, replaces it and clears it with Escape without drawing history', async () => {
    const { overlay } = await mountChart(
      <TradingChart data={measurementSeries} />,
    )
    const measureButton = screen.getByRole('button', { name: 'Measure' })
    const readout = () =>
      lastOverlayTexts(contexts.get(overlay)).find((text) =>
        /\b(?:bar|bars) ·/.test(text),
      )
    const drag = (
      pointerId: number,
      start: readonly [number, number],
      end: readonly [number, number],
    ) => {
      fireEvent.pointerDown(overlay, {
        pointerId,
        button: 0,
        clientX: start[0],
        clientY: start[1],
      })
      fireEvent.pointerMove(overlay, {
        pointerId,
        clientX: end[0],
        clientY: end[1],
      })
      fireEvent.pointerUp(overlay, {
        pointerId,
        button: 0,
        clientX: end[0],
        clientY: end[1],
      })
    }

    fireEvent.click(measureButton)
    expect(measureButton).toHaveAttribute('aria-pressed', 'true')
    drag(801, [120, 130], [570, 330])
    await waitFor(() => expect(readout()).toContain('%'))
    const firstReadout = readout()
    fireEvent.pointerLeave(overlay)
    await waitFor(() => expect(readout()).toBe(firstReadout))

    drag(802, [300, 220], [300, 220])
    await waitFor(() => {
      expect(readout()).toContain('%')
      expect(readout()).not.toBe(firstReadout)
    })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Redo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    fireEvent.keyDown(screen.getByRole('group', { name: 'DEMO chart' }), {
      key: 'Escape',
    })
    await waitFor(() => {
      expect(measureButton).not.toHaveAttribute('aria-pressed', 'true')
      expect(readout()).toBeUndefined()
    })
  })

  it('keeps Measure enabled for a Datafeed-backed chart', async () => {
    const feed = createSyntheticDatafeed()
    await mountChart(<TradingChart datafeed={feed} defaultInterval="1m" />)
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1m/),
    )
    const measureButton = screen.getByRole('button', { name: 'Measure' })
    expect(measureButton).not.toHaveAttribute('aria-disabled')
    fireEvent.click(measureButton)
    expect(measureButton).toHaveAttribute('aria-pressed', 'true')
  })

  it('clears a pinned Measure overlay when another drawing tool is selected', async () => {
    const { overlay } = await mountChart(
      <TradingChart data={measurementSeries} />,
    )
    const readout = () =>
      lastOverlayTexts(contexts.get(overlay)).find((text) =>
        /\b(?:bar|bars) ·/.test(text),
      )
    fireEvent.click(screen.getByRole('button', { name: 'Measure' }))
    fireEvent.pointerDown(overlay, { button: 0, clientX: 120, clientY: 130 })
    fireEvent.pointerMove(overlay, { clientX: 570, clientY: 330 })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 570,
      clientY: 330,
    })
    await waitFor(() => expect(readout()).toBeDefined())

    fireEvent.click(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    )
    await waitFor(() => expect(readout()).toBeUndefined())
    expect(screen.getByRole('button', { name: 'Measure' })).not.toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('supports touch Measure and cancels an unfinished drag on pinch', async () => {
    const { overlay } = await mountChart(
      <TradingChart data={measurementSeries} />,
    )
    const measureButton = screen.getByRole('button', { name: 'Measure' })
    const readout = () =>
      lastOverlayTexts(contexts.get(overlay)).find((text) =>
        /\b(?:bar|bars) ·/.test(text),
      )
    fireEvent.click(measureButton)
    fireEvent.pointerDown(overlay, {
      pointerId: 812,
      pointerType: 'touch',
      button: 0,
      clientX: 120,
      clientY: 130,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 812,
      pointerType: 'touch',
      clientX: 500,
      clientY: 330,
    })
    await waitFor(() =>
      expect(lastOverlayTexts(contexts.get(overlay)).join(' | ')).toContain(
        '%',
      ),
    )
    fireEvent.pointerDown(overlay, {
      pointerId: 813,
      pointerType: 'touch',
      button: 0,
      clientX: 310,
      clientY: 250,
    })
    await waitFor(() => expect(readout()).toBeUndefined())
    expect(measureButton).toHaveAttribute('aria-pressed', 'true')
  })

  it('does not save a temporary Measure overlay in layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={measurementSeries} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Measure' }))
    fireEvent.pointerDown(overlay, { button: 0, clientX: 120, clientY: 120 })
    fireEvent.pointerMove(overlay, { clientX: 540, clientY: 320 })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 540,
      clientY: 320,
    })
    await waitFor(() =>
      expect(
        lastOverlayTexts(contexts.get(overlay)).some((text) =>
          /\b(?:bar|bars) ·/.test(text),
        ),
      ).toBe(true),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Ruler' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = parseLayoutState(records[0]!.content)
    expect(saved.drawings).toEqual([])
    expect(saved).not.toHaveProperty('measurement')
  })

  it('creates a Ray from previewed anchors and exposes it in the object tree', async () => {
    const { main, overlay } = await mountChart(<TradingChart />)
    const candlesBefore = candleWicks(contexts.get(main))
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Ray' }))
    fireEvent.pointerDown(overlay, { button: 0, clientX: 200, clientY: 100 })
    fireEvent.pointerMove(overlay, { clientX: 300, clientY: 150 })
    await waitFor(() =>
      expect(
        contexts
          .get(main)
          ?.calls.some(
            (call) =>
              call.op === 'setLineDash' && String(call.args[0]) === '5,3',
          ),
      ).toBe(true),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 300, clientY: 150 })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )
    expect(candleWicks(contexts.get(main))).toEqual(candlesBefore)
    const undoButton = screen.getByRole('button', { name: 'Undo' })
    const redoButton = screen.getByRole('button', { name: 'Redo' })
    await waitFor(() => expect(undoButton).not.toHaveAttribute('aria-disabled'))
    expect(redoButton).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(undoButton)
    await waitFor(() =>
      expect(undoButton).toHaveAttribute('aria-disabled', 'true'),
    )
    expect(redoButton).not.toHaveAttribute('aria-disabled')
    expect(candleWicks(contexts.get(main))).toEqual(candlesBefore)
    fireEvent.click(redoButton)
    await waitFor(() => expect(undoButton).not.toHaveAttribute('aria-disabled'))
    expect(redoButton).toHaveAttribute('aria-disabled', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    let item = await screen.findByRole('treeitem', { name: /ray 1/i })
    fireEvent.click(screen.getByRole('button', { name: 'Hide Ray 1' }))
    expect(item).toHaveTextContent('Hidden')
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(undoButton)
    await waitFor(() => expect(undoButton).not.toHaveAttribute('aria-disabled'))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    item = await screen.findByRole('treeitem', { name: /ray 1/i })
    expect(item).not.toHaveTextContent('Hidden')
    fireEvent.click(screen.getByRole('button', { name: 'Remove Ray 1' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(undoButton)
    await waitFor(() => expect(undoButton).not.toHaveAttribute('aria-disabled'))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /ray 1/i }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(redoButton)
    await waitFor(() =>
      expect(redoButton).toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
  })

  it('creates a one-click Vertical line that stays time-anchored and editable', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const handleCenter = () => {
      const handle = lastFrame(context).find(
        (call) =>
          call.op === 'rect' &&
          call.args[2] === 6 &&
          call.args[3] === 6 &&
          call.style.strokeStyle === '#9598a1',
      )
      return handle
        ? {
            x: Number(handle.args[0]) + 3,
            y: Number(handle.args[1]) + 3,
          }
        : null
    }
    await chooseLineTool('Vertical line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 280, clientY: 180 })
    await waitFor(() => expect(handleCenter()).not.toBeNull())
    expect(candleWicks(context)).toEqual(candles)
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const initialHandle = handleCenter()!
    fireEvent.click(screen.getByRole('button', { name: 'Log scale' }))
    await waitFor(() =>
      expect(handleCenter()?.x).toBeCloseTo(initialHandle.x, 0),
    )

    dragPlot(
      overlay,
      [initialHandle.x, initialHandle.y],
      [initialHandle.x + 36, initialHandle.y],
    )
    await waitFor(() => expect(handleCenter()?.x).not.toBe(initialHandle.x))
    const movedX = handleCenter()!.x
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handleCenter()?.x).toBe(initialHandle.x))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handleCenter()?.x).toBe(movedX))

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Vertical line 1/i }),
    ).toBeInTheDocument()
  })

  it('creates a one-click Cross line and keeps both arms on its shared anchor', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const anchorHandle = () => {
      const handle = lastFrame(context).find(
        (call) =>
          call.op === 'rect' &&
          call.args[2] === 6 &&
          call.args[3] === 6 &&
          call.style.strokeStyle === '#9598a1',
      )
      return handle
        ? {
            x: Number(handle.args[0]) + 3,
            y: Number(handle.args[1]) + 3,
          }
        : null
    }
    await chooseLineTool('Cross line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 280, clientY: 180 })
    await waitFor(() => expect(anchorHandle()).not.toBeNull())
    expect(candleWicks(context)).toEqual(candles)
    const initial = anchorHandle()!

    dragPlot(overlay, [initial.x, initial.y], [initial.x + 36, initial.y + 22])
    await waitFor(() => expect(anchorHandle()).not.toEqual(initial))
    const moved = anchorHandle()!
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(anchorHandle()).toEqual(initial))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(anchorHandle()).toEqual(moved))

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Cross line 1/i }),
    ).toBeInTheDocument()
  })

  it('creates a Horizontal Ray from its anchor and edits the single handle', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const handle = () => {
      const call = lastFrame(context).find(
        (item) =>
          item.op === 'rect' &&
          item.args[2] === 6 &&
          item.args[3] === 6 &&
          item.style.strokeStyle === '#9598a1',
      )
      return call ? [Number(call.args[0]) + 3, Number(call.args[1]) + 3] : null
    }

    await chooseLineTool('Horizontal Ray')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 280, clientY: 180 })
    await waitFor(() => expect(handle()).not.toBeNull())
    expect(candleWicks(context)).toEqual(candles)
    const original = handle()!

    dragPlot(
      overlay,
      [original[0], original[1]],
      [original[0] + 32, original[1] + 18],
    )
    await waitFor(() => expect(handle()).not.toEqual(original))
    const moved = handle()!
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handle()).toEqual(original))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handle()).toEqual(moved))
    fireEvent.keyDown(screen.getByRole('img', { name: /chart with 40 bars/ }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Horizontal Ray 1/i }),
    ).toBeInTheDocument()
  })

  it('clears Horizontal Ray drawings when the symbol changes', async () => {
    const { overlay, rerender } = await mountChart(
      <TradingChart symbol="DEMO" data={series(30)} />,
    )
    await chooseLineTool('Horizontal Ray')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 260, clientY: 200 })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
        'aria-disabled',
      ),
    )
    rerender(<TradingChart symbol="ACME" data={series(30)} />)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('extends a two-anchor line in both directions and edits its anchors', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === '#9598a1',
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])
    await chooseLineTool('Extended line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 200, clientY: 150 })
    fireEvent.pointerMove(overlay, { clientX: 350, clientY: 250 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 350, clientY: 250 })
    await waitFor(() => expect(handles()).toHaveLength(2))
    expect(candleWicks(context)).toEqual(candles)

    const firstAnchors = handles()
    const lineMidpoint = [
      (firstAnchors[0]![0] + firstAnchors[1]![0]) / 2,
      (firstAnchors[0]![1] + firstAnchors[1]![1]) / 2,
    ] as const
    dragPlot(overlay, lineMidpoint, [
      lineMidpoint[0] + 30,
      lineMidpoint[1] + 18,
    ])
    await waitFor(() => expect(handles()).not.toEqual(firstAnchors))
    const movedAnchors = handles()
    dragPlot(
      overlay,
      [movedAnchors[0]![0], movedAnchors[0]![1]],
      [movedAnchors[0]![0] + 18, movedAnchors[0]![1] - 10],
    )
    await waitFor(() => expect(handles()[0]).not.toEqual(movedAnchors[0]))
    expect(handles()[1]).toEqual(movedAnchors[1])
    const editedAnchors = handles()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(movedAnchors))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(editedAnchors))

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Extended line 1/i }),
    ).toBeInTheDocument()
  })

  it('creates and edits an Extended line through both plot edges', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === '#9598a1',
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])

    await chooseLineTool('Extended line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 200, clientY: 150 })
    fireEvent.pointerMove(overlay, { clientX: 350, clientY: 250 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 350, clientY: 250 })
    await waitFor(() => expect(handles()).toHaveLength(2))
    expect(candleWicks(context)).toEqual(candles)

    const original = handles()
    const midpoint = [
      (original[0]![0] + original[1]![0]) / 2,
      (original[0]![1] + original[1]![1]) / 2,
    ] as const
    dragPlot(overlay, midpoint, [midpoint[0] + 25, midpoint[1] + 15])
    await waitFor(() => expect(handles()).not.toEqual(original))
    const moved = handles()
    dragPlot(
      overlay,
      [moved[0]![0], moved[0]![1]],
      [moved[0]![0] + 18, moved[0]![1] - 10],
    )
    await waitFor(() => expect(handles()[0]).not.toEqual(moved[0]))
    expect(handles()[1]).toEqual(moved[1])
    const edited = handles()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(moved))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(edited))

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Extended line 1/i }),
    ).toBeInTheDocument()
  })

  it('creates a Triangle pattern with three clicks and restores it with history', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(40)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Triangle pattern' }),
    )
    for (const [clientX, clientY] of [
      [160, 180],
      [430, 280],
      [350, 380],
    ]) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
    }
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    const treeitem = await screen.findByRole('treeitem', {
      name: 'Triangle pattern 1',
    })
    expect(treeitem).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Triangle pattern 1' }),
    ).toBeInTheDocument()
  })

  it('creates a five-anchor Head and Shoulders pattern on the fifth click', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(40)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Head and Shoulders',
      }),
    )
    const undo = screen.getByRole('button', { name: 'Undo' })
    expect(undo).toHaveAttribute('aria-disabled', 'true')
    const pivots = [
      [160, 240],
      [270, 320],
      [360, 160],
      [450, 320],
      [560, 240],
    ]
    for (const [index, [clientX, clientY]] of pivots.entries()) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
      if (index < 4) expect(undo).toHaveAttribute('aria-disabled', 'true')
    }
    await waitFor(() =>
      expect(undo).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: 'Head and Shoulders pattern 1',
      }),
    ).toBeInTheDocument()
  })

  it('creates, edits and layout-restores a Double Top/Bottom pattern', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const labelPosition = () => {
      const label = lastFrame(context).find(
        (call) => call.op === 'fillText' && call.args[0] === 'Double Top',
      )
      return label ? [label.args[1], label.args[2]] : null
    }
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Double Top/Bottom pattern',
      }),
    )
    const pivots = [
      [160, 180],
      [360, 340],
      [560, 185],
    ]
    for (const [clientX, clientY] of pivots) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
    }
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )
    await waitFor(() => expect(labelPosition()).not.toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: 'Double Top/Bottom pattern 1',
      }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Double Top layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = parseLayoutState(records[0]!.content).drawings
    expect(saved).toEqual([
      expect.objectContaining({
        type: 'doubleTopBottomPattern',
        anchors: expect.any(Array),
      }),
    ])
    expect(saved[0]!.anchors).toHaveLength(3)
    const originalLabel = labelPosition()

    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: pivots[1]![0],
      clientY: pivots[1]![1],
    })
    fireEvent.pointerMove(overlay, { clientX: 380, clientY: 310 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 380, clientY: 310 })
    await waitFor(() => expect(labelPosition()).not.toEqual(originalLabel))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(labelPosition()).toEqual(originalLabel))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(labelPosition()).not.toEqual(originalLabel))

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Double Top layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: 'Double Top/Bottom pattern 1',
      }),
    ).toBeInTheDocument()
  })

  it('rejects an invalid Double Top/Bottom pattern without history', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(40)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Double Top/Bottom pattern',
      }),
    )
    for (const [clientX, clientY] of [
      [160, 180],
      [360, 340],
      [560, 410],
    ]) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
    }
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Patterns' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.queryByRole('treeitem')).toBeNull()
  })

  it('creates, edits and layout-restores a six-point Elliott Impulse Wave', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            ['0', '1', '2', '3', '4', '5'].includes(String(call.args[0])),
        )
        .map((call) => [call.args[0], call.args[1], call.args[2]])
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Elliott Impulse Wave',
      }),
    )
    const pivots = [
      [160, 260],
      [230, 200],
      [300, 300],
      [370, 150],
      [440, 240],
      [510, 120],
    ]
    const undo = screen.getByRole('button', { name: 'Undo' })
    for (const [index, [clientX, clientY]] of pivots.entries()) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
      if (index < 5) expect(undo).toHaveAttribute('aria-disabled', 'true')
    }
    await nextFrame(main)
    await waitFor(() =>
      expect(undo).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await waitFor(() => expect(labels()).toHaveLength(6))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: 'Elliott Impulse Wave 1',
      }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Elliott Wave layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const savedDrawings = parseLayoutState(records[0]!.content).drawings
    expect(savedDrawings).toEqual([
      expect.objectContaining({
        type: 'elliottImpulseWave',
        anchors: expect.any(Array),
      }),
    ])
    expect(savedDrawings[0]!.anchors).toHaveLength(6)
    const originalLabels = labels()

    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: pivots[0]![0],
      clientY: pivots[0]![1],
    })
    fireEvent.pointerMove(overlay, { clientX: 180, clientY: 280 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 180, clientY: 280 })
    await nextFrame(main)
    await waitFor(() => expect(labels()).not.toEqual(originalLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await nextFrame(main)
    await waitFor(() => expect(labels()).toEqual(originalLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await nextFrame(main)
    await waitFor(() => expect(labels()).not.toEqual(originalLabels))

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Elliott Wave layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await nextFrame(main)
    await waitFor(() => expect(labels()).toEqual(originalLabels))
  })

  it('rejects an Elliott Impulse Wave whose pivot times are out of order', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(80)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Elliott Impulse Wave',
      }),
    )
    const pivots = [
      [160, 260],
      [230, 200],
      [300, 300],
      [370, 150],
      [440, 240],
      [400, 120],
    ]
    for (const [clientX, clientY] of pivots) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
    }
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Patterns' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.queryByRole('treeitem')).toBeNull()
  })

  it('creates, edits and layout-restores an Elliott Correction Wave', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            ['0', 'A', 'B', 'C'].includes(String(call.args[0])) &&
            call.style.fillStyle === lightTheme.crosshairColor,
        )
        .map((call) => [call.args[0], call.args[1], call.args[2]])
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Elliott Correction Wave',
      }),
    )
    const pivots = [
      [160, 260],
      [270, 200],
      [380, 300],
      [500, 180],
    ]
    const undo = screen.getByRole('button', { name: 'Undo' })
    for (const [index, [clientX, clientY]] of pivots.entries()) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
      if (index < 3) expect(undo).toHaveAttribute('aria-disabled', 'true')
    }
    await nextFrame(main)
    await waitFor(() =>
      expect(undo).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await waitFor(() =>
      expect(labels().map(([label]) => label)).toEqual(['0', 'A', 'B', 'C']),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: 'Elliott Correction Wave 1',
      }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Elliott Correction layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = parseLayoutState(records[0]!.content).drawings
    expect(saved).toEqual([
      expect.objectContaining({
        type: 'elliottCorrectionWave',
        anchors: expect.any(Array),
      }),
    ])
    expect(saved[0]!.anchors).toHaveLength(4)
    const originalLabels = labels()

    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: pivots[0]![0],
      clientY: pivots[0]![1],
    })
    fireEvent.pointerMove(overlay, { clientX: 180, clientY: 280 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 180, clientY: 280 })
    await nextFrame(main)
    await waitFor(() => expect(labels()).not.toEqual(originalLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await nextFrame(main)
    await waitFor(() => expect(labels()).toEqual(originalLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await nextFrame(main)
    await waitFor(() => expect(labels()).not.toEqual(originalLabels))

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Elliott Correction layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await nextFrame(main)
    await waitFor(() => expect(labels()).toEqual(originalLabels))
  })

  it('rejects Elliott Correction Wave anchors out of time order', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(80)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Elliott Correction Wave',
      }),
    )
    for (const [clientX, clientY] of [
      [160, 260],
      [270, 200],
      [380, 300],
      [340, 180],
    ]) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
    }
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Patterns' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.queryByRole('treeitem')).toBeNull()
  })

  it('cancels an incomplete Head and Shoulders pattern with Escape', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(40)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Patterns' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: 'Head and Shoulders',
      }),
    )
    for (const [clientX, clientY] of [
      [160, 240],
      [270, 320],
      [360, 160],
      [450, 320],
    ]) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
    }
    const stage = screen.getByRole('img', { name: /chart with 40 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('creates a Parallel Channel with three clicks and edits its width anchor', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const handles = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'rect' &&
            call.args[2] === 6 &&
            call.args[3] === 6 &&
            call.style.strokeStyle === '#9598a1',
        )
        .map((call) => [Number(call.args[0]) + 3, Number(call.args[1]) + 3])

    await chooseParallelChannelTool()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 160, clientY: 180 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 160, clientY: 180 })
    fireEvent.pointerMove(overlay, { clientX: 430, clientY: 280 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 430, clientY: 280 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 430, clientY: 280 })
    const stage = screen.getByRole('img', { name: /chart with 40 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    await chooseParallelChannelTool()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 160, clientY: 180 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 160, clientY: 180 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 430, clientY: 280 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 430, clientY: 280 })
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    fireEvent.pointerMove(overlay, { clientX: 350, clientY: 380 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 350, clientY: 380 })
    await waitFor(() => expect(handles()).toHaveLength(3))
    expect(candleWicks(context)).toEqual(candles)

    const beforeBodyMove = handles()
    dragPlot(overlay, [315, 280], [330, 292])
    await waitFor(() => expect(handles()).not.toEqual(beforeBodyMove))

    const original = handles()
    dragPlot(
      overlay,
      [original[2]![0], original[2]![1]],
      [original[2]![0] + 28, original[2]![1] - 16],
    )
    await waitFor(() => expect(handles()[2]).not.toEqual(original[2]))
    const edited = handles()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(handles()).toEqual(original))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(handles()).toEqual(edited))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Parallel channel 1/i }),
    ).toBeInTheDocument()
  })

  it("creates Andrews' Pitchfork with three anchors", async () => {
    const { overlay } = await mountChart(<TradingChart data={series(40)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', {
        name: "Andrews' Pitchfork",
      }),
    )
    const undo = screen.getByRole('button', { name: 'Undo' })
    const anchors = [
      [160, 280],
      [360, 190],
      [360, 370],
    ]
    for (const [index, [clientX, clientY]] of anchors.entries()) {
      fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
      if (index < 2) expect(undo).toHaveAttribute('aria-disabled', 'true')
    }
    await waitFor(() =>
      expect(undo).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('button', { name: "Andrews' Pitchfork 1" }),
    ).toBeInTheDocument()
  })

  it('creates, moves and edits an Ellipse with preview and history', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(40)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const ellipsePaths = () =>
      lastFrame(context)
        .filter((call) => call.op === 'ellipse')
        .map((call) => call.args.slice(0, 5))

    await chooseEllipseTool()
    dragPlot(overlay, [180, 180], [180, 180])
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )
    expect(ellipsePaths()).toHaveLength(0)

    dragPlot(overlay, [170, 130], [430, 340])
    await waitFor(() => expect(ellipsePaths()).toHaveLength(1))
    expect(candleWicks(context)).toEqual(candles)
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Ellipse 1/i }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    const beforeMove = ellipsePaths()[0]!
    dragPlot(
      overlay,
      [Number(beforeMove[0]), Number(beforeMove[1])],
      [Number(beforeMove[0]) + 25, Number(beforeMove[1]) + 20],
    )
    await waitFor(() => expect(ellipsePaths()[0]).not.toEqual(beforeMove))
    const beforeEdit = ellipsePaths()[0]!
    const firstCorner: readonly [number, number] = [
      Number(beforeEdit[0]) - Number(beforeEdit[2]),
      Number(beforeEdit[1]) - Number(beforeEdit[3]),
    ]
    dragPlot(overlay, firstCorner, [firstCorner[0] + 18, firstCorner[1] - 12])
    await waitFor(() => expect(ellipsePaths()[0]).not.toEqual(beforeEdit))
    const afterEdit = ellipsePaths()[0]
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(ellipsePaths()[0]).toEqual(beforeEdit))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(ellipsePaths()[0]).toEqual(afterEdit))
  })

  it('creates a dragged rectangle and reflects global lock and hide state in the tree', async () => {
    const { overlay } = await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Rectangle' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 240, clientY: 130 })
    fireEvent.pointerMove(overlay, { clientX: 340, clientY: 220 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 340, clientY: 220 })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    const item = await screen.findByRole('treeitem', { name: /Rectangle 1/ })
    expect(item).toHaveTextContent('Rectangle 1')
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Lock all drawing tools' }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Rectangle 1/ }),
    ).toHaveTextContent('HiddenLocked')
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    fireEvent.click(undo)
    await waitFor(() => expect(redo).not.toHaveAttribute('aria-disabled'))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Rectangle 1/ }),
    ).toHaveTextContent('HiddenLocked')
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(redo)
    await waitFor(() => expect(redo).toHaveAttribute('aria-disabled', 'true'))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('saves and restores global Lock all and Hide all modes with layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(40)} layoutStorage={storage} />,
    )
    const modeButton = (
      name: 'Lock all drawing tools' | 'Hide all drawing tools',
    ) => screen.getByRole('button', { name })
    const setMode = async (
      name: 'Lock all drawing tools' | 'Hide all drawing tools',
      enabled: boolean,
    ) => {
      const button = modeButton(name)
      if (button.getAttribute('aria-pressed') !== String(enabled))
        fireEvent.click(button)
      await waitFor(() =>
        expect(button).toHaveAttribute('aria-pressed', String(enabled)),
      )
    }
    const saveLayout = async (name: string, saveAsNew: boolean) => {
      fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
      fireEvent.change(
        await screen.findByRole('textbox', { name: 'Layout name' }),
        { target: { value: name } },
      )
      fireEvent.click(
        screen.getByRole('button', {
          name: saveAsNew ? 'Save as new' : 'Save layout',
        }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Save chart layout' }),
        ).toBeNull(),
      )
    }
    const loadLayout = async (
      name: string,
      lockAll: boolean,
      hideAll: boolean,
    ) => {
      fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
      fireEvent.click(
        await screen.findByRole('button', { name: `Load layout ${name}` }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Chart layouts' }),
        ).toBeNull(),
      )
      await waitFor(() => {
        expect(modeButton('Lock all drawing tools')).toHaveAttribute(
          'aria-pressed',
          String(lockAll),
        )
        expect(modeButton('Hide all drawing tools')).toHaveAttribute(
          'aria-pressed',
          String(hideAll),
        )
      })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Rectangle' }),
    )
    dragPlot(overlay, [240, 130], [340, 220])
    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    const historyBeforeModes = {
      undo: undo.getAttribute('aria-disabled'),
      redo: redo.getAttribute('aria-disabled'),
    }

    await setMode('Lock all drawing tools', true)
    await setMode('Hide all drawing tools', false)
    expect(undo.getAttribute('aria-disabled')).toBe(historyBeforeModes.undo)
    expect(redo.getAttribute('aria-disabled')).toBe(historyBeforeModes.redo)
    await saveLayout('Lock only', false)
    expect(parseLayoutState(records[0]!.content).lockAll).toBe(true)
    expect(parseLayoutState(records[0]!.content).hideAll).toBe(false)

    await setMode('Lock all drawing tools', false)
    await setMode('Hide all drawing tools', true)
    await saveLayout('Hide only', true)
    expect(parseLayoutState(records[1]!.content).lockAll).toBe(false)
    expect(parseLayoutState(records[1]!.content).hideAll).toBe(true)
    for (const record of records.slice(0, 2)) {
      const savedDrawing = parseLayoutState(record.content).drawings[0]
      expect(savedDrawing?.locked).toBe(false)
      expect(savedDrawing?.hidden).toBe(false)
    }

    await loadLayout('Lock only', true, false)
    expect(parseLayoutState(records[0]!.content).drawings[0]).toMatchObject({
      locked: false,
      hidden: false,
    })
    await loadLayout('Hide only', false, true)
    expect(parseLayoutState(records[1]!.content).drawings[0]).toMatchObject({
      locked: false,
      hidden: false,
    })

    const legacy = JSON.parse(records[0]!.content) as Record<string, unknown>
    delete legacy.lockAll
    delete legacy.hideAll
    await storage.save({
      id: 'legacy-global-drawing-modes',
      name: 'Legacy global drawing modes',
      updatedAt: Date.now(),
      content: JSON.stringify(legacy),
    })
    await loadLayout('Legacy global drawing modes', false, false)
  })

  it('clears pending rectangle placement and keeps clear-all undoable', async () => {
    const { overlay } = await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Horizontal line' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 220, clientY: 110 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 220, clientY: 110 })
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Remove all drawing tools' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide all drawing tools' }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Rectangle' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 240, clientY: 130 })
    fireEvent.pointerMove(overlay, { clientX: 340, clientY: 220 })
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.pointerUp(overlay, { button: 0, clientX: 340, clientY: 220 })
    expect(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    ).toHaveAttribute('aria-disabled', 'true')
    expect(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    ).toHaveAttribute('aria-description', 'No drawing objects are available.')
    expect(
      screen.getByRole('button', { name: 'Hide all drawing tools' }),
    ).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Horizontal line/ }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('treeitem', { name: /Rectangle/ })).toBeNull()
  })

  it('cancels an uncommitted line preview with Escape', async () => {
    const { overlay } = await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Trend line' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 220, clientY: 110 })
    fireEvent.pointerMove(overlay, { clientX: 300, clientY: 150 })
    const stage = screen.getByRole('img', { name: /chart with 6000 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('previews and commits a Fibonacci retracement with default levels', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} />,
    )
    const levels = () => fibonacciLevelPaths(contexts.get(main))
    fireEvent.click(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    )
    expect(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    ).toHaveAttribute('aria-pressed', 'true')

    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 220,
      clientY: 110,
    })
    fireEvent.pointerMove(overlay, { clientX: 320, clientY: 150 })
    await waitFor(() => expect(levels()).toHaveLength(7))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(levels()).toHaveLength(0))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 220,
      clientY: 110,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 220,
      clientY: 110,
    })
    fireEvent.pointerMove(overlay, { clientX: 320, clientY: 150 })
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 320,
      clientY: 150,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 320,
      clientY: 150,
    })
    await waitFor(() => expect(levels()).toHaveLength(7))
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
        'aria-disabled',
      ),
    )
  })

  it('previews, edits and restores a Fibonacci Fan drawing', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            String(call.args[0]).includes('% '),
        )
        .map((call) => call.args[0])
    const origin = { clientX: 220, clientY: 110 }
    const endpoint = { clientX: 320, clientY: 150 }
    const placeOrigin = () => {
      fireEvent.pointerDown(overlay, { ...origin, button: 0 })
      fireEvent.pointerUp(overlay, { ...origin, button: 0 })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Fan' }))
    placeOrigin()
    fireEvent.pointerMove(overlay, endpoint)
    await waitFor(() => expect(labels()).toHaveLength(3))
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(labels()).toHaveLength(0))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Fan' }))
    placeOrigin()
    fireEvent.pointerMove(overlay, endpoint)
    fireEvent.pointerDown(overlay, { ...endpoint, button: 0 })
    fireEvent.pointerUp(overlay, { ...endpoint, button: 0 })
    await waitFor(() => expect(labels()).toHaveLength(3))
    const originalLabels = labels()
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Fan layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'fibonacciFan',
        anchors: expect.any(Array),
      }),
    ])

    fireEvent.pointerDown(overlay, { ...endpoint, button: 0 })
    fireEvent.pointerMove(overlay, { clientX: 350, clientY: 180 })
    fireEvent.pointerUp(overlay, { clientX: 350, clientY: 180, button: 0 })
    await waitFor(() => expect(labels()).not.toEqual(originalLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(labels()).toEqual(originalLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(labels()).not.toEqual(originalLabels))

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Fan layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Fibonacci Fan 1' }),
    ).toBeInTheDocument()
  })

  it('previews and commits a three-anchor Fibonacci Channel drawing', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} />,
    )
    const context = contexts.get(main)
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            String(call.args[0]).includes('% '),
        )
        .map((call) => call.args[0])
    const anchors = [
      [180, 180],
      [340, 300],
      [260, 240],
    ] as const
    const place = (point: readonly [number, number]) => {
      fireEvent.pointerDown(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Channel' }))
    place(anchors[0])
    place(anchors[1])
    fireEvent.pointerMove(overlay, {
      clientX: anchors[2][0],
      clientY: anchors[2][1],
    })
    await waitFor(() => expect(labels()).toHaveLength(9))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(labels()).toHaveLength(0))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Channel' }))
    for (const point of anchors) place(point)
    await waitFor(() => expect(labels()).toHaveLength(9))
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const committedLabels = labels()
    dragPlot(overlay, anchors[2], [280, 260])
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(labels()).toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Fibonacci Channel 1' }),
    ).toBeInTheDocument()
  })

  it('previews, edits and layout-restores a two-anchor Gann Fan drawing', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const angleLabels = new Set([
      '1x8',
      '1x4',
      '1x3',
      '1x2',
      '1x1',
      '2x1',
      '3x1',
      '4x1',
      '8x1',
    ])
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            angleLabels.has(String(call.args[0]).split(' ')[0]!),
        )
        .map((call) => String(call.args[0]))
    const anchors = [
      [180, 180],
      [340, 300],
    ] as const
    const place = (point: readonly [number, number]) => {
      fireEvent.pointerDown(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Gann Fan' }))
    place(anchors[0])
    fireEvent.pointerMove(overlay, {
      clientX: anchors[1][0],
      clientY: anchors[1][1],
    })
    await waitFor(() => expect(labels()).toHaveLength(9))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(labels()).toHaveLength(0))

    fireEvent.click(screen.getByRole('button', { name: 'Gann Fan' }))
    place(anchors[0])
    place(anchors[1])
    await waitFor(() => expect(labels()).toHaveLength(9))
    expect(labels().map((label) => label.split(' ')[0])).toEqual([
      '1x8',
      '1x4',
      '1x3',
      '1x2',
      '1x1',
      '2x1',
      '3x1',
      '4x1',
      '8x1',
    ])
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const committedLabels = labels()
    dragPlot(overlay, anchors[1], [360, 280])
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(labels()).toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Gann Fan layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({ type: 'gannFan', anchors: expect.any(Array) }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Gann Fan layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(labels()).toHaveLength(9))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Gann Fan 1' }),
    ).toBeInTheDocument()
  })

  it('previews, edits and layout-restores a two-corner Gann Box drawing', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const ratios = new Set([
      '0.00%',
      '12.50%',
      '25.00%',
      '37.50%',
      '50.00%',
      '62.50%',
      '75.00%',
      '87.50%',
      '100.00%',
    ])
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            ratios.has(String(call.args[0]).split(' ')[0]!),
        )
        .map((call) => String(call.args[0]))
    const corners = [
      [340, 300],
      [180, 180],
    ] as const
    const selectGannBox = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Geometric shapes' }))
      fireEvent.click(
        await screen.findByRole('menuitemradio', { name: 'Gann Box' }),
      )
    }
    const place = (corner: readonly [number, number]) => {
      fireEvent.pointerDown(overlay, {
        button: 0,
        clientX: corner[0],
        clientY: corner[1],
      })
      fireEvent.pointerUp(overlay, {
        button: 0,
        clientX: corner[0],
        clientY: corner[1],
      })
    }

    await selectGannBox()
    place(corners[0])
    fireEvent.pointerMove(overlay, {
      clientX: corners[1][0],
      clientY: corners[1][1],
    })
    await waitFor(() => expect(labels()).toHaveLength(18))
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(labels()).toHaveLength(0))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    await selectGannBox()
    place(corners[0])
    place(corners[1])
    await waitFor(() => expect(labels()).toHaveLength(18))
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const committedLabels = labels()
    dragPlot(overlay, corners[1], [160, 200])
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(labels()).toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Gann Box layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({ type: 'gannBox', anchors: expect.any(Array) }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Gann Box layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(labels()).toHaveLength(18))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Gann Box 1' }),
    ).toBeInTheDocument()
  })

  it('previews, edits and layout-restores Fibonacci Arcs', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const ratios = new Set(['38.20%', '50.00%', '61.80%'])
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            ratios.has(String(call.args[0]).split(' ')[0]!),
        )
        .map((call) => String(call.args[0]))
    const anchors = [
      [220, 180],
      [340, 300],
    ] as const
    const place = (point: readonly [number, number]) => {
      fireEvent.pointerDown(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Arcs' }))
    place(anchors[0])
    fireEvent.pointerMove(overlay, {
      clientX: anchors[1][0],
      clientY: anchors[1][1],
    })
    await waitFor(() => expect(labels()).toHaveLength(3))
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(labels()).toHaveLength(0))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Arcs' }))
    place(anchors[0])
    place(anchors[1])
    await waitFor(() => expect(labels()).toHaveLength(3))
    expect(labels().map((label) => label.split(' ')[0])).toEqual([
      '38.20%',
      '50.00%',
      '61.80%',
    ])
    const committedLabels = labels()
    dragPlot(overlay, anchors[1], [360, 280])
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(labels()).toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Fibonacci Arcs layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'fibonacciArcs',
        anchors: expect.any(Array),
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Fibonacci Arcs layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(labels()).toHaveLength(3))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Fibonacci Arcs 1' }),
    ).toBeInTheDocument()
  })

  it('previews, edits and layout-restores Fibonacci Circles', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const ratios = new Set([
      '23.60%',
      '38.20%',
      '50.00%',
      '61.80%',
      '78.60%',
      '100.00%',
      '161.80%',
      '261.80%',
      '361.80%',
      '423.60%',
      '461.80%',
    ])
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            ratios.has(String(call.args[0]).split(' ')[0]!),
        )
        .map((call) => String(call.args[0]))
    const anchors = [
      [220, 180],
      [340, 300],
    ] as const
    const place = (point: readonly [number, number]) => {
      fireEvent.pointerDown(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Circles' }))
    place(anchors[0])
    fireEvent.pointerMove(overlay, {
      clientX: anchors[1][0],
      clientY: anchors[1][1],
    })
    await waitFor(() => expect(labels()).toHaveLength(11))
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(labels()).toHaveLength(0))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Circles' }))
    place(anchors[0])
    place(anchors[1])
    await waitFor(() => expect(labels()).toHaveLength(11))
    const committedLabels = labels()
    dragPlot(overlay, anchors[1], [360, 280])
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(labels()).toEqual(committedLabels))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Fibonacci Circles layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'fibonacciCircles',
        anchors: expect.any(Array),
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Fibonacci Circles layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(labels()).toHaveLength(11))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Fibonacci Circles 1' }),
    ).toBeInTheDocument()
  })

  it('previews, edits and layout-restores a Fibonacci Spiral', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const anchors = [
      [220, 180],
      [340, 300],
    ] as const
    const curve = () => {
      const calls = lastFrame(context)
      for (let end = calls.length - 1; end >= 0; end--) {
        if (calls[end]?.op !== 'stroke') continue
        let start = end - 1
        while (start >= 0 && calls[start]?.op === 'lineTo') start--
        const segmentCalls = calls.slice(start + 1, end)
        if (segmentCalls.length === 192)
          return segmentCalls.map((call) => call.args)
      }
      return null
    }
    const place = (point: readonly [number, number]) => {
      fireEvent.pointerDown(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Spiral' }))
    place(anchors[0])
    fireEvent.pointerMove(overlay, {
      clientX: anchors[1][0],
      clientY: anchors[1][1],
    })
    await waitFor(() => expect(curve()).not.toBeNull())
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(curve()).toBeNull())
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Spiral' }))
    place(anchors[0])
    place(anchors[1])
    await waitFor(() => expect(curve()).not.toBeNull())
    const committedSegments = curve()
    dragPlot(overlay, anchors[1], [360, 280])
    await waitFor(() => expect(curve()).not.toEqual(committedSegments))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(curve()).toEqual(committedSegments))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Fibonacci Spiral layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'fibonacciSpiral',
        anchors: expect.any(Array),
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Fibonacci Spiral layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(curve()).not.toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Fibonacci Spiral 1' }),
    ).toBeInTheDocument()
  })

  it('previews, edits and layout-restores a Fibonacci Wedge', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const ratios = new Set([
      '23.60%',
      '38.20%',
      '50.00%',
      '61.80%',
      '78.60%',
      '100.00%',
      '161.80%',
      '261.80%',
      '361.80%',
      '423.60%',
      '461.80%',
    ])
    const labels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            ratios.has(String(call.args[0]).split(' ')[0]!),
        )
        .map((call) => String(call.args[0]))
    const anchors = [
      [220, 180],
      [340, 300],
    ] as const
    const place = (point: readonly [number, number]) => {
      fireEvent.pointerDown(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
      fireEvent.pointerUp(overlay, {
        button: 0,
        clientX: point[0],
        clientY: point[1],
      })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Wedge' }))
    place(anchors[0])
    fireEvent.pointerMove(overlay, {
      clientX: anchors[1][0],
      clientY: anchors[1][1],
    })
    await waitFor(() => expect(labels()).toHaveLength(11))
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(labels()).toHaveLength(0))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Fibonacci Wedge' }))
    place(anchors[0])
    place(anchors[1])
    await waitFor(() => expect(labels()).toHaveLength(11))
    const committedLabels = labels()
    dragPlot(overlay, anchors[1], [360, 280])
    await waitFor(() => expect(labels()).not.toEqual(committedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(labels()).toEqual(committedLabels))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Fibonacci Wedge layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'fibonacciWedge',
        anchors: expect.any(Array),
      }),
    ])
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Fibonacci Wedge layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(labels()).toHaveLength(11))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Fibonacci Wedge 1' }),
    ).toBeInTheDocument()
  })

  it('draws, cancels, moves and layout-restores mouse and touch Brush strokes', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const selectBrush = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
      const dialog = await screen.findByRole('dialog', { name: 'Quick search' })
      fireEvent.change(
        within(dialog).getByRole('searchbox', {
          name: 'Search drawings, settings and functions',
        }),
        { target: { value: 'brush' } },
      )
      fireEvent.click(await screen.findByRole('option', { name: 'Brush' }))
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Quick search' }),
        ).toBeNull(),
      )
    }
    const selectHighlighter = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
      const dialog = await screen.findByRole('dialog', { name: 'Quick search' })
      fireEvent.change(
        within(dialog).getByRole('searchbox', {
          name: 'Search drawings, settings and functions',
        }),
        { target: { value: 'highlighter' } },
      )
      fireEvent.click(
        await screen.findByRole('option', { name: 'Highlighter' }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Quick search' }),
        ).toBeNull(),
      )
    }
    const drawMouseStroke = () => {
      fireEvent.pointerDown(overlay, {
        pointerId: 31,
        pointerType: 'mouse',
        button: 0,
        clientX: 220,
        clientY: 220,
      })
      fireEvent.pointerMove(overlay, {
        pointerId: 31,
        pointerType: 'mouse',
        clientX: 250,
        clientY: 225,
      })
      fireEvent.pointerMove(overlay, {
        pointerId: 31,
        pointerType: 'mouse',
        clientX: 290,
        clientY: 250,
      })
      fireEvent.pointerMove(overlay, {
        pointerId: 31,
        pointerType: 'mouse',
        clientX: 340,
        clientY: 240,
      })
      fireEvent.pointerUp(overlay, {
        pointerId: 31,
        pointerType: 'mouse',
        button: 0,
        clientX: 340,
        clientY: 240,
      })
    }
    const drawTouchStroke = () => {
      fireEvent.pointerDown(overlay, {
        pointerId: 32,
        pointerType: 'touch',
        button: 0,
        clientX: 250,
        clientY: 320,
      })
      fireEvent.pointerMove(overlay, {
        pointerId: 32,
        pointerType: 'touch',
        clientX: 285,
        clientY: 300,
      })
      fireEvent.pointerMove(overlay, {
        pointerId: 32,
        pointerType: 'touch',
        clientX: 325,
        clientY: 335,
      })
      fireEvent.pointerUp(overlay, {
        pointerId: 32,
        pointerType: 'touch',
        button: 0,
        clientX: 325,
        clientY: 335,
      })
    }

    await selectBrush()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 180, clientY: 180 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 180, clientY: 180 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 180, clientY: 180 })
    fireEvent.pointerMove(overlay, { clientX: 220, clientY: 200 })
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 220, clientY: 200 })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    await selectBrush()
    drawMouseStroke()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Brush 1' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Brush layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const savedPath = parseLayoutState(records[0]!.content).drawings[0]!
    expect(savedPath.type).toBe('brush')
    expect(savedPath.anchors.length).toBeGreaterThanOrEqual(2)

    dragPlot(overlay, [290, 250], [310, 265])
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Brush layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Brush 1' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    await selectBrush()
    expect(
      screen.getByRole('button', { name: 'Annotation tools' }),
    ).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(
      screen.getByRole('button', { name: 'Stay in drawing mode' }),
    )
    expect(
      screen.getByRole('button', { name: 'Stay in drawing mode' }),
    ).toHaveAttribute('aria-pressed', 'true')
    drawTouchStroke()
    expect(
      screen.getByRole('button', { name: 'Annotation tools' }),
    ).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Brush 1' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: 'Brush 2' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    await selectHighlighter()
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    const highlighterItem = await screen.findByRole('menuitemradio', {
      name: 'Highlighter',
    })
    expect(highlighterItem).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(highlighterItem)
    expect(
      screen.getByRole('button', { name: 'Annotation tools' }),
    ).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Annotation tools' }))
    const activeHighlighter = await screen.findByRole('menuitemradio', {
      name: 'Highlighter',
    })
    expect(activeHighlighter).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(activeHighlighter)
    fireEvent.pointerDown(overlay, {
      pointerId: 33,
      pointerType: 'mouse',
      button: 0,
      clientX: 200,
      clientY: 280,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 33,
      pointerType: 'mouse',
      clientX: 250,
      clientY: 300,
    })
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' &&
            call.style.lineWidth === 8 &&
            call.style.globalAlpha === 0.35,
        ),
      ).toBe(true),
    )
    fireEvent.pointerMove(overlay, {
      pointerId: 33,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 290,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 33,
      pointerType: 'mouse',
      button: 0,
      clientX: 300,
      clientY: 290,
    })
    expect(
      screen.getByRole('button', { name: 'Annotation tools' }),
    ).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Highlighter 3' }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        lastFrame(context).some(
          (call) =>
            call.op === 'stroke' &&
            call.style.lineWidth === 8 &&
            call.style.globalAlpha === 0.35,
        ),
      ).toBe(true),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    drawTouchStroke()
    fireEvent.pointerDown(overlay, {
      pointerId: 34,
      pointerType: 'touch',
      button: 0,
      clientX: 400,
      clientY: 320,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 34,
      pointerType: 'touch',
      button: 0,
      clientX: 400,
      clientY: 320,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: 'Highlighter 4' }),
    ).toBeInTheDocument()
  })

  it('creates and layout-restores a Fibonacci Time Zones drawing', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} layoutStorage={storage} />,
    )
    const context = contexts.get(main)
    const zoneLabels = new Set([
      '0',
      '1',
      '2',
      '3',
      '5',
      '8',
      '13',
      '21',
      '34',
      '55',
      '89',
    ])
    const zoneXs = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' && zoneLabels.has(String(call.args[0])),
        )
        .map((call) => call.args[1])
    const origin = { clientX: 220, clientY: 110 }
    const endpoint = { clientX: 320, clientY: 150 }
    fireEvent.click(
      screen.getByRole('button', { name: 'Fibonacci Time Zones' }),
    )
    fireEvent.pointerDown(overlay, { ...origin, button: 0 })
    fireEvent.pointerUp(overlay, { ...origin, button: 0 })
    fireEvent.pointerMove(overlay, endpoint)
    await nextFrame(main)
    await waitFor(() => expect(zoneXs().length).toBeGreaterThan(1))
    fireEvent.keyDown(screen.getByRole('img', { name: /chart with 80 bars/ }), {
      key: 'Escape',
    })
    await nextFrame(main)
    await waitFor(() => expect(zoneXs()).toHaveLength(0))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Fibonacci Time Zones' }),
    )
    fireEvent.pointerDown(overlay, { ...origin, button: 0 })
    fireEvent.pointerUp(overlay, { ...origin, button: 0 })
    fireEvent.pointerMove(overlay, endpoint)
    fireEvent.pointerDown(overlay, { ...endpoint, button: 0 })
    fireEvent.pointerUp(overlay, { ...endpoint, button: 0 })
    await nextFrame(main)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )
    const originalZones = zoneXs()
    expect(originalZones.length).toBeGreaterThan(1)
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: 'Fibonacci Time Zones 1',
      }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Time Zones layout' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const savedDrawings = parseLayoutState(records[0]!.content).drawings
    expect(savedDrawings).toEqual([
      expect.objectContaining({
        type: 'fibonacciTimeZones',
        anchors: expect.any(Array),
      }),
    ])
    expect(savedDrawings[0]!.anchors).toHaveLength(2)

    fireEvent.pointerDown(overlay, { ...endpoint, button: 0 })
    fireEvent.pointerMove(overlay, { clientX: 350, clientY: 180 })
    fireEvent.pointerUp(overlay, { clientX: 350, clientY: 180, button: 0 })
    await nextFrame(main)
    await waitFor(() => expect(zoneXs()).not.toEqual(originalZones))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await nextFrame(main)
    await waitFor(() => expect(zoneXs()).toEqual(originalZones))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await nextFrame(main)
    await waitFor(() => expect(zoneXs()).not.toEqual(originalZones))

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Time Zones layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await nextFrame(main)
    await waitFor(() => expect(zoneXs()).toEqual(originalZones))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: 'Fibonacci Time Zones 1',
      }),
    ).toBeInTheDocument()
  })

  it('creates a bullish Trend-Based Fib Extension from three anchors', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} />,
    )
    const context = contexts.get(main)
    const candles = candleWicks(context)
    const levelLabels = () =>
      lastFrame(context)
        .filter(
          (call) =>
            call.op === 'fillText' &&
            typeof call.args[0] === 'string' &&
            String(call.args[0]).includes('% '),
        )
        .map((call) => call.args[0])
    const firstLevelStart = () => {
      const calls = lastFrame(context)
      const labelIndex = calls.findIndex(
        (call) =>
          call.op === 'fillText' && String(call.args[0]).startsWith('0.00% '),
      )
      const label = calls[labelIndex]
      const y = Number(label?.args[2]) + 2
      const move = calls
        .slice(0, labelIndex)
        .reverse()
        .find((call) => call.op === 'moveTo' && Number(call.args[1]) === y)
      return [Number(move?.args[0]), y] as const
    }

    await chooseFibonacciExtensionTool()
    const anchors = [
      [180, 180],
      [340, 300],
      [260, 240],
    ] as const
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: anchors[0][0],
      clientY: anchors[0][1],
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: anchors[0][0],
      clientY: anchors[0][1],
    })
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: anchors[1][0],
      clientY: anchors[1][1],
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: anchors[1][0],
      clientY: anchors[1][1],
    })
    fireEvent.pointerMove(overlay, {
      clientX: anchors[2][0],
      clientY: anchors[2][1],
    })
    await waitFor(() => expect(levelLabels()).toHaveLength(5))
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(levelLabels()).toHaveLength(0))

    await chooseFibonacciExtensionTool()
    for (const [index, [clientX, clientY]] of anchors.entries()) {
      if (index > 0) {
        fireEvent.pointerMove(overlay, { clientX, clientY })
      }
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
      fireEvent.pointerUp(overlay, { button: 0, clientX, clientY })
    }
    await waitFor(() => expect(levelLabels()).toHaveLength(5))
    expect(levelLabels().map((label) => String(label).split(' ')[0])).toEqual([
      '0.00%',
      '61.80%',
      '100.00%',
      '161.80%',
      '261.80%',
    ])
    expect(candleWicks(context)).toEqual(candles)
    expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const originalLabels = levelLabels()
    const [levelX, levelY] = firstLevelStart()
    dragPlot(overlay, [levelX + 20, levelY], [levelX + 40, levelY + 12])
    await waitFor(() => expect(levelLabels()).not.toEqual(originalLabels))
    const editedLabels = levelLabels()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(levelLabels()).toEqual(originalLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await waitFor(() => expect(levelLabels()).toEqual(editedLabels))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: /Trend-Based Fib Extension 1/i,
      }),
    ).toBeInTheDocument()
  })

  it('undoes and redoes a saved Fib level edit without changing the view', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} />,
    )
    const candlesBefore = candleWicks(contexts.get(main))
    fireEvent.click(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    )
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 220,
      clientY: 110,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 220,
      clientY: 110,
    })
    fireEvent.pointerMove(overlay, { clientX: 320, clientY: 150 })
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 320,
      clientY: 150,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 320,
      clientY: 150,
    })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
        'aria-disabled',
      ),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Settings for Fibonacci retracement 1',
      }),
    )
    fireEvent.change(
      screen.getByRole('spinbutton', { name: 'Coefficient for level 1' }),
      { target: { value: '0.5' } },
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Save Fibonacci levels' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    fireEvent.click(undo)
    await waitFor(() => expect(redo).not.toHaveAttribute('aria-disabled'))
    expect(candleWicks(contexts.get(main))).toEqual(candlesBefore)

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Settings for Fibonacci retracement 1',
      }),
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Coefficient for level 1' }),
    ).toHaveValue(0)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    fireEvent.click(redo)
    await waitFor(() => expect(undo).not.toHaveAttribute('aria-disabled'))
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Settings for Fibonacci retracement 1',
      }),
    )
    expect(
      screen.getByRole('spinbutton', { name: 'Coefficient for level 1' }),
    ).toHaveValue(0.5)
    expect(candleWicks(contexts.get(main))).toEqual(candlesBefore)
  })

  it('records a multi-move Fib drag as one undo step', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} />,
    )
    const levels = () => fibonacciLevelPaths(contexts.get(main))
    fireEvent.click(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    )
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 220,
      clientY: 110,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 220,
      clientY: 110,
    })
    fireEvent.pointerMove(overlay, { clientX: 320, clientY: 150 })
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 320,
      clientY: 150,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 320,
      clientY: 150,
    })
    await waitFor(() => expect(levels()).toHaveLength(7))
    const beforeDrag = levels()
    const middle = beforeDrag[3]!
    const x = (middle[0]!.x + middle[1]!.x) / 2
    const y = middle[0]!.y

    fireEvent.pointerDown(overlay, { button: 0, clientX: x, clientY: y })
    fireEvent.pointerMove(overlay, { clientX: x + 20, clientY: y + 10 })
    fireEvent.pointerMove(overlay, { clientX: x + 40, clientY: y + 20 })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: x + 40,
      clientY: y + 20,
    })
    await waitFor(() => expect(levels()).not.toEqual(beforeDrag))

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(levels()).toEqual(beforeDrag))
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
      'aria-disabled',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(levels()).toHaveLength(0))
  })

  it('supports history shortcuts and does not undo drawings from an input dialog', async () => {
    const { overlay } = await mountChart(
      <TradingChart
        data={series(80)}
        layoutStorage={createLayoutStorage([])}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Horizontal line' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 260, clientY: 140 })
    const stage = screen.getByRole('img', { name: /chart with 80 bars/ })
    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    await waitFor(() => expect(undo).not.toHaveAttribute('aria-disabled'))

    stage.focus()
    fireEvent.keyDown(stage, { key: 'z', ctrlKey: true })
    await waitFor(() => expect(redo).not.toHaveAttribute('aria-disabled'))
    fireEvent.keyDown(stage, { key: 'z', metaKey: true, shiftKey: true })
    await waitFor(() => expect(undo).not.toHaveAttribute('aria-disabled'))
    fireEvent.keyDown(stage, { key: 'z', ctrlKey: true })
    await waitFor(() => expect(redo).not.toHaveAttribute('aria-disabled'))
    fireEvent.keyDown(stage, { key: 'y', ctrlKey: true })
    await waitFor(() => expect(undo).not.toHaveAttribute('aria-disabled'))

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    const dialog = await screen.findByRole('dialog', {
      name: 'Save chart layout',
    })
    const name = within(dialog).getByRole('textbox', { name: 'Layout name' })
    fireEvent.change(name, { target: { value: 'input-undo-guard' } })
    fireEvent.keyDown(name, { key: 'z', ctrlKey: true })
    expect(undo).not.toHaveAttribute('aria-disabled')
    fireEvent.keyDown(dialog, { key: 'Escape' })
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Save chart layout' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Horizontal line 1/ }),
    ).toBeInTheDocument()
  })

  it('moves Fib prices vertically on touch and respects lock/hide', async () => {
    const { main, overlay } = await mountChart(
      <TradingChart data={series(80)} />,
    )
    const levels = () => fibonacciLevelPaths(contexts.get(main))
    fireEvent.click(
      screen.getByRole('button', { name: 'Fibonacci retracement' }),
    )
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 220,
      clientY: 110,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 220,
      clientY: 110,
    })
    fireEvent.pointerMove(overlay, { clientX: 320, clientY: 150 })
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 320,
      clientY: 150,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: 320,
      clientY: 150,
    })
    await waitFor(() => expect(levels()).toHaveLength(7))

    fireEvent.click(screen.getByRole('button', { name: 'Log scale' }))
    await nextFrame(main)
    const beforeMove = levels()
    expect(beforeMove).toHaveLength(7)
    const middleLine = beforeMove[3]!
    const middleX = (middleLine[0]!.x + middleLine[1]!.x) / 2
    const middleY = middleLine[0]!.y
    fireEvent.pointerDown(overlay, {
      pointerId: 801,
      pointerType: 'touch',
      button: 0,
      clientX: middleX,
      clientY: middleY,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 801,
      pointerType: 'touch',
      button: 0,
      clientX: middleX,
      clientY: middleY,
    })
    fireEvent.pointerDown(overlay, {
      pointerId: 802,
      pointerType: 'touch',
      button: 0,
      clientX: middleX,
      clientY: middleY,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 802,
      pointerType: 'touch',
      clientX: middleX,
      clientY: middleY + 35,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 802,
      pointerType: 'touch',
      button: 0,
      clientX: middleX,
      clientY: middleY + 35,
    })
    await waitFor(() =>
      expect(levels()[3]?.[0]?.y).not.toBe(beforeMove[3]?.[0]?.y),
    )
    const afterMove = levels()
    expect(afterMove.map((path) => path.map((point) => point.x))).toEqual(
      beforeMove.map((path) => path.map((point) => point.x)),
    )
    expect(afterMove.map((path) => path[0]!.y)).not.toEqual(
      beforeMove.map((path) => path[0]!.y),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Lock all drawing tools' }),
    )
    const locked = levels()
    fireEvent.pointerDown(overlay, {
      pointerId: 803,
      pointerType: 'mouse',
      button: 0,
      clientX: middleX,
      clientY: middleY + 35,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 803,
      pointerType: 'mouse',
      clientX: middleX + 20,
      clientY: middleY + 50,
    })
    fireEvent.pointerUp(overlay, {
      pointerId: 803,
      pointerType: 'mouse',
      button: 0,
      clientX: middleX + 20,
      clientY: middleY + 50,
    })
    await nextFrame(main)
    expect(levels()).toEqual(locked)

    fireEvent.click(
      screen.getByRole('button', { name: 'Lock all drawing tools' }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide all drawing tools' }),
    )
    await waitFor(() => expect(levels()).toHaveLength(0))
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide all drawing tools' }),
    )
    await waitFor(() => expect(levels()).toHaveLength(7))
  })

  it('drops a captured drawing gesture on PointerCancel', async () => {
    const { overlay } = await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Ray' }))
    fireEvent.pointerDown(overlay, { button: 0, clientX: 220, clientY: 110 })
    fireEvent.pointerMove(overlay, { clientX: 300, clientY: 150 })
    fireEvent.pointerCancel(overlay, { button: 0, clientX: 300, clientY: 150 })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('keeps drawings across view changes and clears them when the symbol changes', async () => {
    const { overlay, rerender } = await mountChart(
      <TradingChart symbol="DEMO" />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Horizontal line' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 260, clientY: 140 })
    await placeTextAnnotation(overlay, 'Symbol marker', [320, 180])
    await placeIconMarker(overlay, 'Circle', [420, 220])
    await choosePositionTool('Long position')
    dragPlot(overlay, [480, 150], [650, 330])
    await chooseEllipseTool()
    dragPlot(overlay, [500, 220], [650, 380])
    await chooseLineTool('Vertical line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 620, clientY: 220 })
    await chooseLineTool('Cross line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 350, clientY: 260 })
    await chooseLineTool('Extended line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 220, clientY: 150 })
    fireEvent.pointerMove(overlay, { clientX: 450, clientY: 260 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 450, clientY: 260 })
    await chooseParallelChannelTool()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 480, clientY: 160 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 660, clientY: 250 })
    fireEvent.pointerMove(overlay, { clientX: 570, clientY: 340 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 570, clientY: 340 })
    await chooseDatePriceRangeTool()
    dragPlot(overlay, [200, 160], [380, 280])
    await chooseFibonacciExtensionTool()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 250, clientY: 180 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 430, clientY: 260 })
    fireEvent.pointerMove(overlay, { clientX: 330, clientY: 220 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 330, clientY: 220 })
    fireEvent.click(screen.getByRole('button', { name: 'Percent scale' }))
    fireEvent.click(screen.getByRole('button', { name: '1 hour' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: '5 minutes' }),
    )
    rerender(<TradingChart symbol="DEMO" theme="dark" />)
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Horizontal line 1/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Text annotation 2/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Circle marker 3/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Long position 4/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Ellipse 5/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Vertical line 6/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Cross line 7/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Extended line 8/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Parallel channel 9/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Date and Price Range 10/ }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', {
        name: /Trend-Based Fib Extension 11/,
      }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    rerender(<TradingChart symbol="ACME" />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
      expect(screen.getByRole('button', { name: 'Redo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
    })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('moves a selected drawing body and deletes it with the keyboard', async () => {
    const { main, overlay } = await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Trend line' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 200, clientY: 100 })
    fireEvent.pointerMove(overlay, { clientX: 320, clientY: 180 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 320, clientY: 180 })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )
    const line = () => {
      const calls = lastFrame(contexts.get(main))
      const stroke = calls.findIndex(
        (call) => call.op === 'stroke' && call.style.strokeStyle === '#9598a1',
      )
      if (stroke < 0) return []
      let begin = -1
      for (let index = 0; index < stroke; index++)
        if (calls[index]!.op === 'beginPath') begin = index
      return calls
        .slice(begin, stroke)
        .filter((call) => call.op === 'moveTo' || call.op === 'lineTo')
        .map((call) => call.args)
    }
    await waitFor(() => expect(line()).toHaveLength(2))
    fireEvent.click(
      screen.getByRole('button', { name: 'Lock all drawing tools' }),
    )
    await nextFrame(main)
    const locked = line()
    let middleX = ((locked[0]![0] as number) + (locked[1]![0] as number)) / 2
    let middleY = ((locked[0]![1] as number) + (locked[1]![1] as number)) / 2
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: middleX,
      clientY: middleY,
    })
    fireEvent.pointerMove(overlay, {
      clientX: middleX + 30,
      clientY: middleY + 20,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: middleX + 30,
      clientY: middleY + 20,
    })
    await nextFrame(main)
    expect(line()).toEqual(locked)
    fireEvent.click(
      screen.getByRole('button', { name: 'Lock all drawing tools' }),
    )
    await nextFrame(main)
    const before = line()
    middleX = ((before[0]![0] as number) + (before[1]![0] as number)) / 2
    middleY = ((before[0]![1] as number) + (before[1]![1] as number)) / 2
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: middleX,
      clientY: middleY,
    })
    fireEvent.pointerMove(overlay, {
      clientX: middleX + 30,
      clientY: middleY + 20,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: middleX + 30,
      clientY: middleY + 20,
    })
    await waitFor(() => expect(line()).not.toEqual(before))
    const beforeEndpoint = line()
    const endpointX = beforeEndpoint[0]![0] as number
    const endpointY = beforeEndpoint[0]![1] as number
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: endpointX,
      clientY: endpointY,
    })
    fireEvent.pointerMove(overlay, {
      clientX: endpointX + 20,
      clientY: endpointY - 15,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      clientX: endpointX + 20,
      clientY: endpointY - 15,
    })
    await waitFor(() => expect(line()).not.toEqual(beforeEndpoint))
    const stage = screen.getByRole('img', { name: /chart with 6000 bars/ })
    stage.focus()
    fireEvent.keyDown(stage, { key: 'Delete' })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('double-tap moves a drawing vertically and ignores locked or hidden objects', async () => {
    const { main, overlay } = await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Trend line' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 200, clientY: 100 })
    fireEvent.pointerMove(overlay, { clientX: 320, clientY: 180 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 320, clientY: 180 })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cursor' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )

    const line = () => {
      const calls = lastFrame(contexts.get(main))
      const stroke = calls.findIndex(
        (call) => call.op === 'stroke' && call.style.strokeStyle === '#9598a1',
      )
      if (stroke < 0) return []
      let begin = -1
      for (let index = 0; index < stroke; index++)
        if (calls[index]!.op === 'beginPath') begin = index
      return calls
        .slice(begin, stroke)
        .filter((call) => call.op === 'moveTo' || call.op === 'lineTo')
        .map((call) => call.args)
    }
    await waitFor(() => expect(line()).toHaveLength(2))
    const touchTap = (pointerId: number, x: number, y: number) => {
      fireEvent.pointerDown(overlay, {
        pointerId,
        pointerType: 'touch',
        button: 0,
        clientX: x,
        clientY: y,
      })
      fireEvent.pointerUp(overlay, {
        pointerId,
        pointerType: 'touch',
        button: 0,
        clientX: x,
        clientY: y,
      })
    }
    const touchDoubleMove = (firstId: number, x: number, y: number) => {
      touchTap(firstId, x, y)
      const secondId = firstId + 1
      fireEvent.pointerDown(overlay, {
        pointerId: secondId,
        pointerType: 'touch',
        button: 0,
        clientX: x,
        clientY: y,
      })
      fireEvent.pointerMove(overlay, {
        pointerId: secondId,
        pointerType: 'touch',
        clientX: x,
        clientY: y + 40,
      })
      fireEvent.pointerUp(overlay, {
        pointerId: secondId,
        pointerType: 'touch',
        button: 0,
        clientX: x,
        clientY: y + 40,
      })
    }

    const original = line()
    const midpointX =
      ((original[0]![0] as number) + (original[1]![0] as number)) / 2
    const midpointY =
      ((original[0]![1] as number) + (original[1]![1] as number)) / 2
    touchTap(601, midpointX, midpointY)
    await nextFrame(main)
    expect(line()).toEqual(original)
    touchDoubleMove(602, midpointX, midpointY)
    await waitFor(() => expect(line()).not.toEqual(original))
    const moved = line()
    expect(moved.map((point) => point[0])).toEqual(
      original.map((point) => point[0]),
    )
    expect(moved.map((point) => point[1])).not.toEqual(
      original.map((point) => point[1]),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Lock all drawing tools' }),
    )
    await nextFrame(main)
    const locked = line()
    const lockedX = ((locked[0]![0] as number) + (locked[1]![0] as number)) / 2
    const lockedY = ((locked[0]![1] as number) + (locked[1]![1] as number)) / 2
    touchDoubleMove(603, lockedX, lockedY)
    await nextFrame(main)
    expect(line()).toEqual(locked)

    fireEvent.click(
      screen.getByRole('button', { name: 'Lock all drawing tools' }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide all drawing tools' }),
    )
    touchDoubleMove(605, lockedX, lockedY)
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide all drawing tools' }),
    )
    await nextFrame(main)
    expect(line()).toEqual(locked)
  })

  it('collapses and restores the drawing toolbar', () => {
    const { container } = render(<TradingChart />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide drawing toolbar' }),
    )
    expect(screen.queryByRole('group', { name: 'Drawing tools' })).toBeNull()
    expect(container.querySelector('.tc-chart__body')).toHaveClass(
      'is-left-hidden',
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Show drawing toolbar' }),
    )
    expect(
      screen.getByRole('group', { name: 'Drawing tools' }),
    ).toBeInTheDocument()
  })

  it('shows the range tabs and the scale switches in the bottom bar', () => {
    const { container } = render(<TradingChart />)
    const bar = container.querySelector<HTMLElement>('.tc-chart__bottom')
    if (!bar) throw new Error('the bottom bar is missing')
    expect(
      within(bar)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual([
      '5y',
      '1y',
      '6m',
      '3m',
      '1m',
      '5d',
      '1d',
      '',
      'Replay',
      'UTC',
      'All hours',
      '%',
      'log',
      'auto',
    ])
    expect(
      screen.getByRole('button', { name: '3 months in 1 hour intervals' }),
    ).toHaveTextContent('3m')
    expect(screen.getByRole('button', { name: 'Go to' })).not.toHaveAttribute(
      'aria-disabled',
    )
    expect(
      screen.getByRole('button', { name: 'Timezone' }),
    ).not.toHaveAttribute('aria-disabled')
    expect(screen.getByRole('button', { name: 'Session' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('lays the toolbars out around the plot in reading order', () => {
    const { container } = render(<TradingChart />)
    const classes = (element: Element): string[] =>
      Array.from(element.children, (child) => child.className)
    const root = container.firstElementChild as HTMLElement
    expect(root).not.toHaveClass('tc-chart--top-hidden')
    expect(classes(root)).toEqual([
      'tc-chart__top tc-toolbar',
      'tc-chart__body',
    ])

    const top = root.children[0] as HTMLElement
    expect(top.firstElementChild?.firstElementChild).toHaveAccessibleName(
      'Symbol search',
    )
    expect(top.lastElementChild?.lastElementChild).toHaveAccessibleName(
      'Snapshot',
    )

    const body = root.children[1] as HTMLElement
    expect(classes(body)).toEqual([
      'tc-chart__left',
      'tc-toggle-left tc-tip',
      'tc-chart__main',
    ])
    const plot = (body.children[2] as HTMLElement).firstElementChild
    expect(plot).toHaveClass('tc-chart__plot')
    expect(classes(plot as HTMLElement).slice(0, 3)).toEqual([
      'tc-chart__stage',
      'tc-mark-overlay',
      'tc-legend',
    ])
    expect(plot?.firstElementChild).toHaveAttribute('role', 'img')

    expect(classes(body.children[2])).toEqual([
      'tc-chart__plot',
      'tc-chart__bottom tc-toolbar',
    ])
    const bottom = body.children[2].children[1] as HTMLElement
    expect(bottom.firstElementChild?.firstElementChild).toHaveTextContent('5y')
    expect(bottom.lastElementChild?.lastElementChild).toHaveAccessibleName(
      'Auto scale',
    )
  })

  it('can hide each toolbar and override chart theme colors', () => {
    const { container } = render(
      <TradingChart
        topToolbar={{
          symbolSearch: false,
          compare: false,
          interval: false,
          chartStyle: false,
          indicators: false,
          indicatorTemplates: false,
          undo: false,
          redo: false,
          saveLayout: false,
          chartLayouts: false,
          quickSearch: false,
          settings: false,
          fullscreen: false,
          snapshot: false,
        }}
        bottomToolbar={{
          rangeTabs: false,
          goToDate: false,
          goToLatest: false,
          barReplay: false,
          timezone: false,
          session: false,
          percentScale: false,
          logScale: false,
          autoScale: false,
        }}
        drawingToolbar={{
          tools: Object.fromEntries(
            DRAWING_TOOL_IDS.map((tool) => [tool, false]),
          ),
          magnetMode: false,
          stayInDrawingMode: false,
          lockAll: false,
          hideAll: false,
          removeAll: false,
          objectTree: false,
          toggleVisibility: false,
        }}
        themeOverrides={{
          background: '#101820',
          upColor: '#36c98f',
          downColor: '#ff6b6b',
          gridColor: '#334455',
        }}
      />,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root).toHaveClass('tc-chart--top-hidden')
    expect(root.querySelector('.tc-chart__top')).toBeNull()
    expect(root.querySelector('.tc-chart__left')).toBeNull()
    expect(root.querySelector('.tc-chart__bottom')).toBeNull()
    expect(root.querySelector('.tc-chart__plot')).toBeInTheDocument()
    expect(root.style.getPropertyValue('--tc-background')).toBe('#101820')
    expect(root.style.getPropertyValue('--tc-up-color')).toBe('#36c98f')
    expect(root.style.getPropertyValue('--tc-down-color')).toBe('#ff6b6b')
    expect(root.style.getPropertyValue('--tc-grid-color')).toBe('#334455')
  })

  it('keeps only enabled top toolbar controls and hides an empty bottom bar', () => {
    const { container } = render(
      <TradingChart
        topToolbar={{
          symbolSearch: false,
          compare: false,
          interval: false,
          chartStyle: false,
          indicators: false,
          indicatorTemplates: false,
          undo: false,
          redo: false,
          saveLayout: false,
          chartLayouts: false,
          quickSearch: false,
          settings: true,
          fullscreen: false,
          snapshot: false,
        }}
        bottomToolbar={{
          rangeTabs: false,
          goToDate: false,
          goToLatest: false,
          barReplay: false,
          timezone: false,
          session: false,
          percentScale: false,
          logScale: false,
          autoScale: false,
        }}
      />,
    )
    const root = container.firstElementChild as HTMLElement
    const top = root.querySelector('.tc-chart__top')
    expect(top).toBeInTheDocument()
    expect(within(top as HTMLElement).getAllByRole('button')).toHaveLength(1)
    expect(
      within(top as HTMLElement).getByRole('button', { name: 'Settings' }),
    ).toBeInTheDocument()
    expect(root.querySelector('.tc-chart__bottom')).toBeNull()
  })

  it('gives every button its own accessible name and a tooltip', () => {
    const { container } = render(<TradingChart symbol="acme" />)
    const buttons = Array.from(container.querySelectorAll('button'))
    expect(buttons).toHaveLength(56)
    const labels = buttons.map(
      (button) => button.getAttribute('aria-label') ?? '',
    )
    expect(labels).not.toContain('')
    expect(new Set(labels).size).toBe(buttons.length)
    for (const button of buttons) {
      expect(button.getAttribute('data-tooltip')).not.toBe('')
    }
    // A tooltip in the top bar names its button; unavailable ones add why.
    const top = container.querySelector<HTMLElement>('.tc-chart__top')
    if (!top) throw new Error('the top bar is missing')
    for (const button of within(top).getAllByRole('button')) {
      expect(button.getAttribute('data-tooltip')).toMatch(
        new RegExp(`^${button.getAttribute('aria-label')}`),
      )
    }
  })

  it('keeps the plot and crosshair aligned at double pixel density', async () => {
    vi.stubGlobal('devicePixelRatio', 2)
    try {
      const { main, overlay } = await mountChart(<TradingChart data={data} />)
      for (const canvas of [main, overlay]) {
        expect(canvas.width).toBe(2 * PLOT_WIDTH)
        expect(contexts.get(canvas)?.calls).toContainEqual(
          expect.objectContaining({
            op: 'setTransform',
            args: [2, 0, 0, 2, 0, 0],
          }),
        )
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('shows more bars when the collapsed toolbar frees room for the plot', async () => {
    const { container, main } = await mountChart(
      <TradingChart data={series(1000)} />,
    )
    const before = candleCount(contexts.get(main))
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide drawing toolbar' }),
    )

    // jsdom has no layout: the plot reports its new width itself.
    const wider = PLOT_WIDTH + 56
    const plot = container.querySelector<HTMLElement>('.tc-chart__plot')
    if (!plot) throw new Error('the plot is missing')
    Object.defineProperty(plot, 'clientWidth', {
      value: wider,
      configurable: true,
    })
    window.dispatchEvent(new Event('resize'))
    await waitFor(() => expect(main.width).toBe(wider))
    expect(candleCount(contexts.get(main), wider)).toBeGreaterThan(before + 40)
  })

  it('starts with automatic price scaling enabled', () => {
    render(<TradingChart />)
    const auto = screen.getByRole('button', { name: 'Auto scale' })
    expect(auto).not.toHaveAttribute('aria-disabled', 'true')
    expect(auto).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('TradingChart interval menu', () => {
  const INTERVAL_LABELS = [
    '1 minute',
    '3 minutes',
    '5 minutes',
    '15 minutes',
    '30 minutes',
    '45 minutes',
    '1 hour',
    '2 hours',
    '3 hours',
    '4 hours',
    '1 day',
    '1 week',
    '1 month',
    '3 months',
    '6 months',
    '12 months',
  ]

  it('opens below the trigger with every interval and the current one checked', async () => {
    const { container } = render(<TradingChart />)
    const trigger = intervalTrigger(container)
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(
      rect({ top: 100, bottom: 130, left: 200 }),
    )
    fireEvent.click(trigger)
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    expect(menu.style.top).toBe('132px')
    expect(menu.style.left).toBe('200px')
    expect(menu).toHaveStyle({ '--tc-menu-background': '#ffffff' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const items = within(menu).getAllByRole('menuitemradio')
    expect(items.map((item) => item.textContent)).toEqual(INTERVAL_LABELS)
    expect(
      within(menu)
        .getAllByRole('group')
        .map((group) => group.getAttribute('aria-label')),
    ).toEqual(['Minutes', 'Hours', 'Days'])
    const checked = within(menu).getByRole('menuitemradio', { checked: true })
    expect(checked).toHaveTextContent('1 hour')
    expect(document.activeElement).toBe(checked)
  })

  it('opens upwards when there is no room below', async () => {
    const { container } = render(<TradingChart />)
    vi.spyOn(
      intervalTrigger(container),
      'getBoundingClientRect',
    ).mockReturnValue(rect({ top: 600, bottom: 630, left: 40 }))
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200)
    fireEvent.click(intervalTrigger(container))
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    expect(menu.style.top).toBe('398px')
    vi.restoreAllMocks()
  })

  it('moves focus with the arrow keys and wraps around', async () => {
    const { container } = render(<TradingChart />)
    fireEvent.click(intervalTrigger(container))
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    const items = within(menu).getAllByRole('menuitemradio')
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[7])
    fireEvent.keyDown(menu, { key: 'End' })
    expect(document.activeElement).toBe(items[15])
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[0])
    fireEvent.keyDown(menu, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(items[15])
    fireEvent.keyDown(menu, { key: 'Home' })
    expect(document.activeElement).toBe(items[0])
  })

  it('selects with Enter, closes and returns focus to the trigger', async () => {
    const { container } = render(<TradingChart />)
    const trigger = intervalTrigger(container)
    fireEvent.click(trigger)
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    fireEvent.keyDown(menu, { key: 'Enter' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(trigger).toHaveTextContent(/^2h/)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(trigger)
  })

  it('changes the series from the keyboard alone', async () => {
    const { container, main } = await mountChart(<TradingChart />)
    const hourly = candleCount(contexts.get(main))
    const trigger = intervalTrigger(container)
    trigger.focus()
    // A browser turns Enter on a button into a click.
    fireEvent.click(trigger)
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    expect(document.activeElement).toBe(
      within(menu).getByRole('menuitemradio', { name: '1 hour' }),
    )

    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    const twoHours = within(menu).getByRole('menuitemradio', {
      name: '2 hours',
    })
    expect(document.activeElement).toBe(twoHours)
    fireEvent.keyDown(twoHours, { key: 'Enter' })

    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(trigger).toHaveTextContent(/^2h/)
    expect(
      screen.getByRole('button', { name: 'Interval: 2 hours' }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(
        'DEMO 2h candlestick chart with 6000 bars',
      ),
    )
    // Half as many bars cover the same time range.
    await waitFor(() =>
      expect(candleCount(contexts.get(main))).toBeLessThan(hourly),
    )
    expect(candleCount(contexts.get(main))).toBeGreaterThan(hourly / 2.2)
    expect(candleCount(contexts.get(main))).toBeLessThan(hourly / 1.8)
    expect(document.activeElement).toBe(trigger)
  })

  it('selects with Space', async () => {
    const { container } = render(<TradingChart />)
    fireEvent.click(intervalTrigger(container))
    const menu = await screen.findByRole('menu', { name: 'Interval' })
    fireEvent.keyDown(menu, { key: 'End' })
    fireEvent.keyDown(menu, { key: ' ' })
    await waitFor(() =>
      expect(intervalTrigger(container)).toHaveTextContent(/^12M/),
    )
  })

  it('closes on Escape and gives focus back', async () => {
    const { container } = render(<TradingChart />)
    const trigger = intervalTrigger(container)
    fireEvent.click(trigger)
    await screen.findByRole('menu', { name: 'Interval' })
    fireEvent.keyDown(
      (document.activeElement as HTMLElement | null) ?? document.body,
      {
        key: 'Escape',
      },
    )
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(trigger)
  })

  it('closes on a press outside, on Tab and when the window resizes', async () => {
    const { container } = render(<TradingChart />)
    const trigger = intervalTrigger(container)
    const open = async () => {
      fireEvent.click(trigger)
      await screen.findByRole('menu', { name: 'Interval' })
    }
    await open()
    fireEvent.pointerDown(document.body)
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())

    await open()
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Tab' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())

    await open()
    window.dispatchEvent(new Event('resize'))
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  })

  it('opens from the legend too, and never shows two menus', async () => {
    const { container } = render(<TradingChart />)
    fireEvent.click(intervalTrigger(container))
    await screen.findByRole('menu', { name: 'Interval' })
    const legendTrigger = screen.getByRole('button', {
      name: 'Interval: 1 hour',
    })
    fireEvent.pointerDown(legendTrigger)
    fireEvent.click(legendTrigger)
    const menus = await screen.findAllByRole('menu', { name: 'Interval' })
    expect(menus).toHaveLength(1)
    expect(legendTrigger).toHaveAttribute('aria-expanded', 'true')
    expect(intervalTrigger(container)).toHaveAttribute('aria-expanded', 'false')
  })

  it('follows the legend title to the selected interval', async () => {
    const { container, main } = await mountChart(<TradingChart />)
    const initial = lastFrame(contexts.get(main))
      .filter((call) => call.op === 'fillRect')
      .map((call) => call.args)
    await chooseInterval(container, '5m')
    await waitFor(() =>
      expect(
        lastFrame(contexts.get(main))
          .filter((call) => call.op === 'fillRect')
          .map((call) => call.args),
      ).not.toEqual(initial),
    )
    expect(
      screen.getByRole('button', { name: 'Interval: 5 minutes' }),
    ).toHaveTextContent('5m')
  })
})

describe('TradingChart legend', () => {
  it('shows the last bar and its change against the bar before', async () => {
    const { container } = await mountChart(
      <TradingChart data={data} symbol="acme" />,
    )
    const rows = container.querySelectorAll('.tc-legend__row')
    expect(rows[0].textContent).toBe(
      'ADemo\u00b71h\u00b7SyntheticO105.00H109.00L103.00C108.00+3.00 (+2.86%)',
    )
    expect(rows[0]).toHaveAttribute('data-direction', 'up')
    expect(rows[1].textContent).toBe('Volume200')
  })

  it('follows the crosshair and falls back to the last bar', async () => {
    const { container, overlay, main } = await mountChart(
      <TradingChart data={data} />,
    )
    const row = (): HTMLElement => {
      const element = container.querySelector<HTMLElement>('.tc-legend__row')
      if (!element) throw new Error('the legend is missing')
      return element
    }
    const middle = candleWicks(contexts.get(main))[1] + 0.5
    overlay.dispatchEvent(
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: middle,
        clientY: 100,
      }),
    )
    await waitFor(() =>
      expect(row().textContent).toBe(
        'DDemo\u00b71h\u00b7SyntheticO110.00H113.00L104.00C105.00\u22125.00 (\u22124.55%)',
      ),
    )
    expect(row()).toHaveAttribute('data-direction', 'down')
    overlay.dispatchEvent(
      new MouseEvent('pointerout', { bubbles: true, relatedTarget: null }),
    )
    await waitFor(() => expect(row()).toHaveAttribute('data-direction', 'up'))
  })

  it('reports raw crosshair time, bar and price, then clears on leave', async () => {
    const onCrosshairMove = vi.fn()
    const onVisibleTimeRangeChange = vi.fn()
    const { main, overlay, rerender } = await mountChart(
      <TradingChart
        data={data}
        defaultIndicators={[
          {
            instanceId: 'crosshair-volume',
            definitionId: 'volume',
            inputs: {},
          },
        ]}
        onCrosshairMove={onCrosshairMove}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
        crosshairColor="#ff00aa"
        crosshairLineStyle="solid"
        pricePrecision={0}
      />,
    )
    expect(onCrosshairMove).not.toHaveBeenCalled()
    const middle = candleWicks(contexts.get(main))[1]! + 0.5
    overlay.dispatchEvent(
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: middle,
        clientY: 100,
      }),
    )
    await waitFor(() => expect(onCrosshairMove).toHaveBeenCalled())
    const mainEvent = onCrosshairMove.mock.lastCall?.[0]
    expect(mainEvent).toEqual(
      expect.objectContaining({
        time: data[1]!.time,
        bar: expect.objectContaining(data[1]!),
        price: expect.any(Number),
      }),
    )
    expect(
      overlay.closest('.tc-chart')?.querySelector('.tc-legend__row')
        ?.textContent,
    ).toContain('O110H113L104C105')
    const eventBeforeStyleChange = mainEvent
    const wicksBeforeStyleChange = candleWicks(contexts.get(main))
    const rangeCallsBeforeStyleChange =
      onVisibleTimeRangeChange.mock.calls.length
    rerender(
      <TradingChart
        data={data}
        defaultIndicators={[
          {
            instanceId: 'crosshair-volume',
            definitionId: 'volume',
            inputs: {},
          },
        ]}
        onCrosshairMove={onCrosshairMove}
        onVisibleTimeRangeChange={onVisibleTimeRangeChange}
        crosshairColor="#00aaff"
        crosshairLineStyle="dotted"
        pricePrecision={0}
      />,
    )
    await nextFrame(main)
    expect(candleWicks(contexts.get(main))).toEqual(wicksBeforeStyleChange)
    expect(onVisibleTimeRangeChange).toHaveBeenCalledTimes(
      rangeCallsBeforeStyleChange,
    )
    expect(onCrosshairMove.mock.lastCall?.[0]).toEqual(eventBeforeStyleChange)

    overlay.dispatchEvent(
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: middle,
        clientY: PLOT_HEIGHT - 50,
      }),
    )
    await waitFor(() =>
      expect(onCrosshairMove.mock.lastCall?.[0]).toEqual(
        expect.objectContaining({ time: data[1]!.time, price: null }),
      ),
    )

    fireEvent.pointerLeave(overlay)
    await waitFor(() => expect(onCrosshairMove).toHaveBeenLastCalledWith(null))
  })

  it('moves the focused crosshair by visible bars and clears it with Escape', async () => {
    const onCrosshairMove = vi.fn()
    const { container, main } = await mountChart(
      <TradingChart data={data} onCrosshairMove={onCrosshairMove} />,
    )
    const stage = container.querySelector<HTMLElement>('.tc-chart__stage')!
    stage.focus()
    const candlesBefore = candleWicks(contexts.get(main))

    fireEvent.keyDown(stage, { key: 'ArrowLeft' })
    await waitFor(() =>
      expect(onCrosshairMove.mock.lastCall?.[0]).toEqual(
        expect.objectContaining({ time: data[1]!.time }),
      ),
    )
    const firstPrice = onCrosshairMove.mock.lastCall![0]!.price
    expect(firstPrice).toEqual(expect.any(Number))

    fireEvent.keyDown(stage, { key: 'ArrowLeft' })
    await waitFor(() =>
      expect(onCrosshairMove.mock.lastCall?.[0]).toEqual(
        expect.objectContaining({ time: data[0]!.time, price: firstPrice }),
      ),
    )
    const callsAtLeftEdge = onCrosshairMove.mock.calls.length
    fireEvent.keyDown(stage, { key: 'ArrowLeft' })
    expect(onCrosshairMove).toHaveBeenCalledTimes(callsAtLeftEdge)
    expect(candleWicks(contexts.get(main))).toEqual(candlesBefore)

    fireEvent.keyDown(stage, { key: 'ArrowRight' })
    await waitFor(() =>
      expect(onCrosshairMove.mock.lastCall?.[0]).toEqual(
        expect.objectContaining({ time: data[1]!.time }),
      ),
    )
    fireEvent.keyDown(stage, { key: 'Escape' })
    await waitFor(() => expect(onCrosshairMove).toHaveBeenLastCalledWith(null))
  })

  it('ignores arrow keys while a non-Cursor drawing tool is active', async () => {
    const onCrosshairMove = vi.fn()
    const { container, main } = await mountChart(
      <TradingChart data={data} onCrosshairMove={onCrosshairMove} />,
    )
    const before = candleWicks(contexts.get(main))
    await chooseLineTool('Trend line')
    const stage = container.querySelector<HTMLElement>('.tc-chart__stage')!
    stage.focus()
    fireEvent.keyDown(stage, { key: 'ArrowLeft' })
    await nextFrame(main)
    expect(onCrosshairMove).not.toHaveBeenCalled()
    expect(candleWicks(contexts.get(main))).toEqual(before)
  })

  it('limits crosshair callback data to the Bar Replay cursor', async () => {
    const onCrosshairMove = vi.fn()
    const { main, overlay } = await mountChart(
      <TradingChart data={data} onCrosshairMove={onCrosshairMove} />,
    )
    const replayStartX = candleWicks(contexts.get(main))[1]! + 0.5
    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: replayStartX,
      clientY: 100,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerType: 'mouse',
      clientX: replayStartX,
      clientY: 100,
    })
    await waitFor(() =>
      expect(screen.getByLabelText('Replay position')).toHaveTextContent('2/3'),
    )
    overlay.dispatchEvent(
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: PLOT_WIDTH - AXIS_WIDTH - 4,
        clientY: 100,
      }),
    )
    await waitFor(() => {
      const event = onCrosshairMove.mock.lastCall?.[0]
      expect(event).not.toBeNull()
      expect(event.time).toBeLessThanOrEqual(data[1]!.time)
    })
  })

  it('reports raw bar click data with null price in an indicator pane', async () => {
    const onBarClick = vi.fn()
    const { main, overlay, unmount } = await mountChart(
      <TradingChart
        data={data}
        onBarClick={onBarClick}
        watermark="Sample chart"
      />,
    )
    const x = candleWicks(contexts.get(main))[1]! + 0.5
    const candlesBefore = candleWicks(contexts.get(main))
    clickPlot(overlay, x, 100)
    expect(onBarClick).toHaveBeenCalledOnce()
    const primaryEvent = onBarClick.mock.lastCall![0] as BarClickEvent
    expect(primaryEvent).toEqual(
      expect.objectContaining({
        time: data[1]!.time,
        bar: data[1],
        price: expect.any(Number),
      }),
    )
    expect(candleWicks(contexts.get(main))).toEqual(candlesBefore)

    unmount()
    const paneView = await mountChart(
      <TradingChart
        data={data}
        defaultIndicators={[
          {
            instanceId: 'bar-click-volume',
            definitionId: 'volume',
            inputs: {},
          },
        ]}
        onBarClick={onBarClick}
      />,
    )
    await screen.findByRole('group', { name: 'Volume values' })
    const paneX = candleWicks(contexts.get(paneView.main))[1]! + 0.5
    clickPlot(paneView.overlay, paneX, PLOT_HEIGHT - 50)
    expect(onBarClick).toHaveBeenCalledTimes(2)
    const indicatorEvent = onBarClick.mock.lastCall![0] as BarClickEvent
    expect(indicatorEvent).toEqual(
      expect.objectContaining({
        time: data[1]!.time,
        bar: data[1],
        price: null,
      }),
    )
  })

  it('ignores bar drags, axes, drawing hits and Bar Replay selection', async () => {
    const onBarClick = vi.fn()
    const { main, overlay } = await mountChart(
      <TradingChart data={data} onBarClick={onBarClick} />,
    )
    const xs = candleWicks(contexts.get(main))
    fireEvent.pointerDown(overlay, {
      button: 0,
      pointerId: 1,
      pointerType: 'mouse',
      clientX: xs[1]! + 0.5,
      clientY: 100,
    })
    fireEvent.pointerMove(overlay, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: xs[1]! + 25,
      clientY: 100,
    })
    fireEvent.pointerUp(overlay, {
      button: 0,
      pointerId: 1,
      pointerType: 'mouse',
      clientX: xs[1]! + 25,
      clientY: 100,
    })
    fireEvent.click(overlay, { button: 0, clientX: xs[1]! + 25, clientY: 100 })
    clickPlot(overlay, PLOT_WIDTH - 3, 100)
    expect(onBarClick).not.toHaveBeenCalled()

    await chooseLineTool('Trend line')
    clickPlot(overlay, xs[0]! + 0.5, 100)
    clickPlot(overlay, xs[2]! + 0.5, 180)
    await nextFrame(main)
    clickPlot(overlay, (xs[0]! + xs[2]!) / 2, 140)
    expect(onBarClick).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
    clickPlot(overlay, xs[1]! + 0.5, 100)
    await waitFor(() =>
      expect(screen.getByLabelText('Replay position')).toHaveTextContent('2/3'),
    )
    expect(onBarClick).not.toHaveBeenCalled()
    clickPlot(overlay, PLOT_WIDTH - AXIS_WIDTH - 4, 100)
    expect(onBarClick).toHaveBeenCalledOnce()
    const replayEvent = onBarClick.mock.lastCall![0] as BarClickEvent
    expect(replayEvent.time).toBeLessThanOrEqual(data[1]!.time)
  })

  it('synchronizes the UTC crosshair time while keeping each panel local to its price', async () => {
    const onReceiverCrosshairMove = vi.fn()
    const comparisonBars = data.map((bar) => ({
      ...bar,
      open: bar.open + 100,
      high: bar.high + 100,
      low: bar.low + 100,
      close: bar.close + 100,
    }))
    const view = render(
      <TradingChartGrid defaultLayout="twoColumns" syncCrosshair>
        <TradingChart data={data} symbol="DEMO" />
        <TradingChart
          data={comparisonBars}
          symbol="ACME"
          onCrosshairMove={onReceiverCrosshairMove}
        />
      </TradingChartGrid>,
    )
    const plots = [
      ...view.container.querySelectorAll<HTMLElement>('.tc-chart__plot'),
    ]
    const mains = [
      ...view.container.querySelectorAll<HTMLCanvasElement>(
        'canvas.tc-chart__canvas',
      ),
    ]
    const overlays = [
      ...view.container.querySelectorAll<HTMLCanvasElement>(
        'canvas.tc-chart__overlay',
      ),
    ]
    expect(plots).toHaveLength(2)
    for (const plot of plots) {
      Object.defineProperty(plot, 'clientWidth', {
        value: PLOT_WIDTH,
        configurable: true,
      })
      Object.defineProperty(plot, 'clientHeight', {
        value: PLOT_HEIGHT,
        configurable: true,
      })
    }
    window.dispatchEvent(new Event('resize'))
    await waitFor(() =>
      expect(mains.every((canvas) => canvas.width === PLOT_WIDTH)).toBe(true),
    )
    const middle = candleWicks(contexts.get(mains[0]))[1]! + 0.5
    fireEvent.pointerMove(overlays[0]!, {
      pointerType: 'mouse',
      clientX: middle,
      clientY: 120,
    })

    const crosshairLines = (canvas: HTMLCanvasElement) => {
      const calls = contexts.get(canvas)?.calls ?? []
      let lastClear = 0
      calls.forEach((call, index) => {
        if (call.op === 'clearRect') lastClear = index
      })
      return calls
        .slice(lastClear)
        .filter(
          (call) =>
            call.op === 'lineTo' &&
            call.style.strokeStyle === lightTheme.crosshairColor,
        )
    }
    await waitFor(() => {
      expect(crosshairLines(overlays[0]!)).toHaveLength(2)
      expect(crosshairLines(overlays[1]!)).toHaveLength(1)
      expect(onReceiverCrosshairMove.mock.lastCall?.[0]).toEqual(
        expect.objectContaining({
          time: data[1]!.time,
          bar: expect.objectContaining(comparisonBars[1]!),
          price: null,
        }),
      )
    })
    const targetLegend = view.container.querySelectorAll('.tc-legend__row')[2]!
    expect(targetLegend.textContent).toContain('C205.00')

    fireEvent.pointerLeave(overlays[0]!)
    await waitFor(() => {
      expect(crosshairLines(overlays[1]!)).toHaveLength(0)
      expect(targetLegend.textContent).toContain('C208.00')
      expect(onReceiverCrosshairMove).toHaveBeenLastCalledWith(null)
    })
    const stages =
      view.container.querySelectorAll<HTMLElement>('.tc-chart__stage')
    stages[0]!.focus()
    fireEvent.keyDown(stages[0]!, { key: 'ArrowLeft' })
    await waitFor(() =>
      expect(onReceiverCrosshairMove.mock.lastCall?.[0]).toEqual(
        expect.objectContaining({
          time: data[1]!.time,
          bar: expect.objectContaining(comparisonBars[1]!),
          price: null,
        }),
      ),
    )
  })

  it('synchronizes a manual price range with visible same-symbol panels only', async () => {
    const { mains, overlays } = await mountPriceScaleGrid(true)
    const initialSource = candleRects(contexts.get(mains[0]))
    const initialReceiver = candleRects(contexts.get(mains[1]))
    const otherSymbolBefore = candleRects(contexts.get(mains[2]))
    fireEvent.pointerDown(overlays[0]!, {
      button: 0,
      pointerType: 'mouse',
      clientX: PLOT_WIDTH - 4,
      clientY: PLOT_HEIGHT / 2,
    })
    fireEvent.pointerMove(overlays[0]!, {
      pointerType: 'mouse',
      clientX: PLOT_WIDTH - 4,
      clientY: PLOT_HEIGHT / 2 + 45,
    })
    fireEvent.pointerUp(overlays[0]!, {
      button: 0,
      pointerType: 'mouse',
      clientX: PLOT_WIDTH - 4,
      clientY: PLOT_HEIGHT / 2 + 45,
    })
    await waitFor(() => {
      expect(candleRects(contexts.get(mains[0]))).not.toEqual(initialSource)
      expect(candleRects(contexts.get(mains[1]))).not.toEqual(initialReceiver)
    })
    expect(candleRects(contexts.get(mains[0]))).toEqual(
      candleRects(contexts.get(mains[1])),
    )
    expect(candleRects(contexts.get(mains[2]))).toEqual(otherSymbolBefore)
  })

  it('ignores a synchronized non-positive range for a log-scale receiver', async () => {
    const negativeBars = series(100).map((bar) => ({
      ...bar,
      open: -100,
      high: -99,
      low: -101,
      close: -100,
    }))
    const { container, mains, overlays } = await mountGridPair(
      false,
      negativeBars,
      series(100),
      true,
      'DEMO',
      'DEMO',
    )
    const panels = container.querySelectorAll<HTMLElement>(
      '.tc-chart-grid__panel',
    )
    const logScale = within(panels[1]!).getByRole('button', {
      name: 'Log scale',
    })
    const receiverBeforeLog = candleRects(contexts.get(mains[1]))
    fireEvent.click(logScale)
    await waitFor(() =>
      expect(logScale).toHaveAttribute('aria-pressed', 'true'),
    )
    await waitFor(() =>
      expect(candleRects(contexts.get(mains[1]))).not.toEqual(
        receiverBeforeLog,
      ),
    )
    const receiverBefore = candleRects(contexts.get(mains[1]))
    const sourceBefore = candleRects(contexts.get(mains[0]))
    fireEvent.pointerDown(overlays[0]!, {
      button: 0,
      pointerType: 'mouse',
      clientX: PLOT_WIDTH - 4,
      clientY: PLOT_HEIGHT / 2,
    })
    fireEvent.pointerMove(overlays[0]!, {
      pointerType: 'mouse',
      clientX: PLOT_WIDTH - 4,
      clientY: PLOT_HEIGHT / 2 + 45,
    })
    fireEvent.pointerUp(overlays[0]!, {
      button: 0,
      pointerType: 'mouse',
      clientX: PLOT_WIDTH - 4,
      clientY: PLOT_HEIGHT / 2 + 45,
    })
    await waitFor(() =>
      expect(candleRects(contexts.get(mains[0]))).not.toEqual(sourceBefore),
    )
    expect(candleRects(contexts.get(mains[1]))).toEqual(receiverBefore)
    expect(logScale).toHaveAttribute('aria-pressed', 'true')
  })

  it('synchronizes visible time ranges after normal cursor wheel zoom and pan', async () => {
    const { mains, overlays } = await mountGridPair(true)
    const initial = candleWicks(contexts.get(mains[1]))
    fireEvent.wheel(overlays[0]!, {
      clientX: PLOT_WIDTH / 2,
      clientY: PLOT_HEIGHT / 2,
      deltaY: -120,
    })
    await waitFor(() =>
      expect(candleWicks(contexts.get(mains[1]))).not.toEqual(initial),
    )
    const afterWheel = candleWicks(contexts.get(mains[1]))
    const sourceAfterWheel = candleWicks(contexts.get(mains[0]))
    expect(sourceAfterWheel).toHaveLength(afterWheel.length)
    sourceAfterWheel.forEach((x, index) =>
      expect(x).toBeCloseTo(afterWheel[index]!, 3),
    )

    fireEvent.pointerDown(overlays[0]!, {
      button: 0,
      pointerType: 'mouse',
      clientX: PLOT_WIDTH / 2,
      clientY: PLOT_HEIGHT / 2,
    })
    fireEvent.pointerMove(overlays[0]!, {
      pointerType: 'mouse',
      clientX: PLOT_WIDTH / 2 - 40,
      clientY: PLOT_HEIGHT / 2,
    })
    fireEvent.pointerUp(overlays[0]!, {
      button: 0,
      pointerType: 'mouse',
      clientX: PLOT_WIDTH / 2 - 40,
      clientY: PLOT_HEIGHT / 2,
    })
    await waitFor(() =>
      expect(candleWicks(contexts.get(mains[1]))).not.toEqual(afterWheel),
    )
    const sourceAfterPan = candleWicks(contexts.get(mains[0]))
    const receiverAfterPan = candleWicks(contexts.get(mains[1]))
    expect(sourceAfterPan).toHaveLength(receiverAfterPan.length)
    sourceAfterPan.forEach((x, index) =>
      expect(x).toBeCloseTo(receiverAfterPan[index]!, 3),
    )
  })

  it('leaves sibling viewports unchanged when time-scale synchronization is disabled', async () => {
    const { mains, overlays } = await mountGridPair(false)
    const initial = candleWicks(contexts.get(mains[1]))
    fireEvent.wheel(overlays[0]!, {
      clientX: PLOT_WIDTH / 2,
      clientY: PLOT_HEIGHT / 2,
      deltaY: -120,
    })
    await waitFor(() =>
      expect(candleWicks(contexts.get(mains[0]))).not.toEqual(initial),
    )
    expect(candleWicks(contexts.get(mains[1]))).toEqual(initial)
  })

  it('keeps a receiver view when its loaded history cannot cover the source range', async () => {
    const { mains, overlays } = await mountGridPair(
      true,
      series(100),
      series(10),
    )
    const receiverInitial = candleWicks(contexts.get(mains[1]))
    const sourceInitial = candleWicks(contexts.get(mains[0]))
    fireEvent.wheel(overlays[0]!, {
      clientX: PLOT_WIDTH / 2,
      clientY: PLOT_HEIGHT / 2,
      deltaY: -120,
    })
    await waitFor(() =>
      expect(candleWicks(contexts.get(mains[0]))).not.toEqual(sourceInitial),
    )
    expect(candleWicks(contexts.get(mains[1]))).toEqual(receiverInitial)
  })

  it('synchronizes interval-menu and range-tab requests across chart panels', async () => {
    const view = render(
      <TradingChartGrid defaultLayout="twoColumns" syncInterval>
        <IntervalStatefulChart symbol="DEMO" />
        <IntervalStatefulChart symbol="ACME" />
      </TradingChartGrid>,
    )
    const panels = view.container.querySelectorAll<HTMLElement>(
      '.tc-chart-grid__panel',
    )
    const source = within(panels[0]!)
    const receiver = within(panels[1]!)
    await waitFor(() => {
      expect(
        source.getByRole('button', { name: '5 minutes' }),
      ).toBeInTheDocument()
      expect(
        receiver.getByRole('button', { name: '5 minutes' }),
      ).toBeInTheDocument()
    })
    fireEvent.click(source.getByRole('button', { name: '5 minutes' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '1 hour' }))
    await waitFor(() => {
      expect(source.getByRole('button', { name: '1 hour' })).toBeInTheDocument()
      expect(
        receiver.getByRole('button', { name: '1 hour' }),
      ).toBeInTheDocument()
    })
    fireEvent.click(
      source.getByRole('button', { name: '5 years in 1 week intervals' }),
    )
    await waitFor(() => {
      expect(source.getByRole('button', { name: '1 week' })).toBeInTheDocument()
      expect(
        receiver.getByRole('button', { name: '1 week' }),
      ).toBeInTheDocument()
    })
    expect(
      source.getByRole('group', { name: 'DEMO chart' }),
    ).toBeInTheDocument()
    expect(
      receiver.getByRole('group', { name: 'ACME chart' }),
    ).toBeInTheDocument()
  })

  it('forwards synchronized intervals to controlled children without changing their prop value', async () => {
    const onIntervalChange = vi.fn()
    const view = render(
      <TradingChartGrid defaultLayout="twoColumns" syncInterval>
        <IntervalStatefulChart symbol="DEMO" />
        <TradingChart
          datafeed={createSyntheticDatafeed()}
          symbol="ACME"
          interval="5m"
          onIntervalChange={onIntervalChange}
        />
      </TradingChartGrid>,
    )
    const panels = view.container.querySelectorAll<HTMLElement>(
      '.tc-chart-grid__panel',
    )
    const source = within(panels[0]!)
    const receiver = within(panels[1]!)
    await waitFor(() =>
      expect(
        source.getByRole('button', { name: '5 minutes' }),
      ).toBeInTheDocument(),
    )
    fireEvent.click(source.getByRole('button', { name: '5 minutes' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '1 hour' }))
    await waitFor(() => expect(onIntervalChange).toHaveBeenCalledWith('1h'))
    expect(
      receiver.getByRole('button', { name: '5 minutes' }),
    ).toBeInTheDocument()
  })

  it('does not change a static-data panel whose interval controls are disabled', async () => {
    const view = render(
      <TradingChartGrid defaultLayout="twoColumns" syncInterval>
        <IntervalStatefulChart symbol="DEMO" />
        <TradingChart data={data} symbol="ACME" defaultInterval="5m" />
      </TradingChartGrid>,
    )
    const panels = view.container.querySelectorAll<HTMLElement>(
      '.tc-chart-grid__panel',
    )
    const source = within(panels[0]!)
    const staticPanel = within(panels[1]!)
    await waitFor(() =>
      expect(
        source.getByRole('button', { name: '5 minutes' }),
      ).toBeInTheDocument(),
    )
    expect(
      staticPanel.getByRole('button', { name: '5 minutes' }),
    ).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(source.getByRole('button', { name: '5 minutes' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '1 hour' }))
    await waitFor(() =>
      expect(
        source.getByRole('button', { name: '1 hour' }),
      ).toBeInTheDocument(),
    )
    expect(
      staticPanel.getByRole('button', { name: '5 minutes' }),
    ).toBeInTheDocument()
  })

  it('formats the volume compactly', async () => {
    const big: Bar[] = [
      { ...data[0], volume: 250 },
      { ...data[1], volume: 118_230 },
      { ...data[2], volume: 2_500_000_000 },
    ]
    const { container } = await mountChart(<TradingChart data={big} />)
    expect(container.querySelectorAll('.tc-legend__row')[1].textContent).toBe(
      'Volume2.50B',
    )
  })

  it('shows placeholders without data', () => {
    const { container } = render(<TradingChart data={[]} />)
    const rows = container.querySelectorAll('.tc-legend__row')
    expect(rows[0].textContent).toBe(
      'DDemo\u00b71h\u00b7SyntheticO\u2205H\u2205L\u2205C\u2205\u2205',
    )
    expect(rows[1].textContent).toBe('Volume\u2205')
  })
})

describe('TradingChart price scale', () => {
  const button = (name: string) => screen.getByRole('button', { name })
  const right = { clientX: PLOT_WIDTH - 10, clientY: 120 }
  const left = { clientX: 20, clientY: 120 }

  it('shares the same mode between the toolbar and context menu for external data', async () => {
    const { overlay } = await mountChart(<TradingChart data={data} />)
    fireEvent.click(button('Percent scale'))
    expect(button('Percent scale')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(button('Log scale'))
    expect(button('Percent scale')).toHaveAttribute('aria-pressed', 'false')
    expect(fireEvent.contextMenu(overlay, right)).toBe(false)
    expect(
      screen.getByRole('menuitemradio', { checked: true }),
    ).toHaveTextContent('Logarithmic')
    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Indexed to 100' }),
    )
    expect(button('Log scale')).toHaveAttribute('aria-pressed', 'false')
    expect(button('Percent scale')).toHaveAttribute('aria-pressed', 'false')
  })

  it('opens a chart-body context menu and preserves the price-axis menu', async () => {
    const { overlay } = await mountChart(<TradingChart />)
    const chart = screen.getByRole('group', { name: 'DEMO chart' })
    expect(fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })).toBe(
      false,
    )
    const menu = await screen.findByRole('menu', { name: 'Chart context menu' })
    expect(
      within(menu).getByRole('menuitem', { name: 'Reset chart view' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(menu, { key: 'Escape' })
    await waitFor(() =>
      expect(
        screen.queryByRole('menu', { name: 'Chart context menu' }),
      ).toBeNull(),
    )
    expect(chart).toHaveFocus()
    expect(fireEvent.contextMenu(overlay, right)).toBe(false)
    expect(
      await screen.findByRole('menu', { name: 'Price scale' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menu', { name: 'Chart context menu' }),
    ).toBeNull()
  })

  it('resets the view and opens supported chart actions from the context menu', async () => {
    const { overlay } = await mountChart(<TradingChart />)
    const day = button('1 day in 1 minute intervals')
    fireEvent.click(day)
    expect(day).toHaveAttribute('aria-pressed', 'true')
    fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Reset chart view' }),
    )
    expect(day).not.toHaveAttribute('aria-pressed', 'true')

    fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Add text note' }),
    )
    expect(button('Annotation tools')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(screen.getByRole('img'), { key: 'Escape' })

    fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Object Tree' }),
    )
    expect(
      await screen.findByRole('dialog', { name: 'Object tree' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Settings' }))
    expect(
      await screen.findByRole('dialog', { name: 'Chart settings' }),
    ).toBeInTheDocument()
  })

  it('toggles and removes drawings from the chart context menu', async () => {
    const { overlay } = await mountChart(<TradingChart data={series(40)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Horizontal line' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 300, clientY: 200 })
    fireEvent.pointerUp(overlay, { button: 0, clientX: 300, clientY: 200 })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )

    fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })
    fireEvent.click(
      await screen.findByRole('menuitemcheckbox', {
        name: 'Hide all drawings',
      }),
    )
    fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })
    expect(
      await screen.findByRole('menuitemcheckbox', {
        name: 'Hide all drawings',
        checked: true,
      }),
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('menuitemcheckbox', { name: 'Hide all drawings' }),
    )
    fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Remove all drawings' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(screen.getByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('moves hit testing to the left and restores keyboard focus', async () => {
    const { overlay } = await mountChart(<TradingChart />)
    fireEvent.contextMenu(overlay, right)
    fireEvent.click(
      screen.getByRole('menuitem', { name: 'Move scale to left' }),
    )
    expect(fireEvent.contextMenu(overlay, right)).toBe(true)
    expect(fireEvent.contextMenu(overlay, left)).toBe(false)
    fireEvent.click(
      screen.getByRole('menuitemcheckbox', { name: 'Invert scale' }),
    )
    const entry = button('Price scale')
    fireEvent.keyDown(entry, { key: 'F10', shiftKey: true })
    expect(
      screen.getByRole('menuitemcheckbox', {
        name: 'Invert scale',
        checked: true,
      }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    expect(entry).toHaveFocus()
  })

  it('keeps a time preset while dragging, cancelling and resetting the price axis', async () => {
    const { main, overlay } = await mountChart(<TradingChart />)
    const day = button('1 day in 1 minute intervals')
    fireEvent.click(day)
    await nextFrame(main)
    const wicks = candleWicks(contexts.get(main))
    fireEvent.pointerDown(overlay, { ...right, button: 0 })
    fireEvent.pointerMove(overlay, { clientX: 250, clientY: 50 })
    await nextFrame(main)
    expect(button('Auto scale')).toHaveAttribute('aria-pressed', 'false')
    expect(candleWicks(contexts.get(main))).toEqual(wicks)
    fireEvent.pointerCancel(overlay)
    fireEvent.doubleClick(overlay, right)
    fireEvent.pointerMove(overlay, { clientX: 250, clientY: 90 })
    expect(button('Auto scale')).toHaveAttribute('aria-pressed', 'true')
    expect(day).toHaveAttribute('aria-pressed', 'true')
  })

  it('freezes prices until data changes and recovers from an invalid log scale', async () => {
    const { main, overlay, rerender } = await mountChart(
      <TradingChart data={data} />,
    )
    fireEvent.click(button('Log scale'))
    await nextFrame(main)
    fireEvent.click(button('Auto scale'))
    expect(button('Auto scale')).toHaveAttribute('aria-pressed', 'false')
    rerender(
      <TradingChart
        data={[{ ...data[0], open: 0, high: 0, low: 0, close: 0 }]}
      />,
    )
    await waitFor(() =>
      expect(button('Log scale')).toHaveAttribute('aria-disabled', 'true'),
    )
    expect(button('Percent scale')).toHaveAttribute('aria-disabled', 'true')
    expect(button('Auto scale')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.contextMenu(overlay, right)
    expect(
      screen.getByRole('menuitemradio', { checked: true }),
    ).toHaveTextContent('Regular')
  })
})

describe('TradingChart fullscreen', () => {
  it('disables the button where the browser has no Fullscreen API', () => {
    render(<TradingChart />)
    const button = screen.getByRole('button', { name: 'Enter full screen' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
  })

  it('enters and leaves fullscreen on request', async () => {
    const exit = installFullscreen()
    render(<TradingChart />)
    const root = screen.getByRole('group', { name: 'DEMO chart' })
    fireEvent.click(screen.getByRole('button', { name: 'Enter full screen' }))
    const leave = await screen.findByRole('button', {
      name: 'Exit full screen',
    })
    expect(document.fullscreenElement).toBe(root)
    fireEvent.click(intervalTrigger(root))
    const menu = await screen.findByRole('menu')
    expect(root).toContainElement(menu)
    fireEvent.keyDown(menu, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(leave)
    expect(
      await screen.findByRole('button', { name: 'Enter full screen' }),
    ).toBeInTheDocument()
    expect(exit).toHaveBeenCalledOnce()
  })
})

describe('TradingChart minute feed', () => {
  function setup() {
    const feed = createSyntheticDatafeed()
    const ready = vi.spyOn(feed, 'onReady')
    let push: (bar: Bar) => void = () => {}
    const subscribe = vi
      .spyOn(feed, 'subscribeBars')
      .mockImplementation((_info, update) => {
        push = update
      })
    const get = vi.spyOn(feed, 'getBars')
    const unsubscribe = vi.spyOn(feed, 'unsubscribeBars')
    return {
      feed,
      ready,
      subscribe,
      get,
      unsubscribe,
      publish: (bar: Bar) => act(() => push(bar)),
    }
  }

  it('never reads the feed during SSR or when given an empty data array', async () => {
    const { feed, ready } = setup()
    expect(renderToStaticMarkup(<TradingChart datafeed={feed} />)).toContain(
      'with 0 bars',
    )
    const { rerender } = render(<TradingChart datafeed={feed} data={[]} />)
    expect(ready).not.toHaveBeenCalled()
    rerender(<TradingChart datafeed={feed} defaultInterval="1m" />)
    await waitFor(() => expect(ready).toHaveBeenCalledOnce())
  })

  it('keeps resolved metadata and a manual scale across live updates and theme changes', async () => {
    const { feed, subscribe, unsubscribe, publish } = setup()
    const info = await feed.resolveSymbol('DEMO')
    vi.spyOn(feed, 'resolveSymbol').mockResolvedValue({
      ...info,
      description: 'Example',
      exchange: 'EX',
    })
    const props = {
      datafeed: feed,
      exchange: 'Local',
      defaultInterval: '1m',
      chartStyle: 'heikinAshi',
    } as const
    const { main, container, rerender, unmount } = await mountChart(
      <TradingChart {...props} />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/650 bars/),
    )
    expect(container.querySelector('.tc-legend')).toHaveTextContent(
      'Example·1m·Local',
    )
    const auto = screen.getByRole('button', { name: 'Auto scale' })
    fireEvent.click(auto)
    rerender(<TradingChart {...props} theme="dark" />)
    publish({
      time: Math.floor(Date.now() / 60000) * 60000 + 60000,
      open: 10,
      high: 16,
      low: 8,
      close: 14,
      volume: 99000,
    })
    await nextFrame(main)
    expect(screen.getByRole('img')).toHaveAccessibleName(/651 bars/)
    expect(container.querySelector('.tc-legend')).toHaveTextContent('C12.00')
    expect(auto).toHaveAttribute('aria-pressed', 'false')
    expect(subscribe).toHaveBeenCalledOnce()
    unmount()
    expect(unsubscribe).toHaveBeenCalledExactlyOnceWith(
      subscribe.mock.calls[0][2],
    )
  })

  it('pages on reaching the left edge and anchors earlier dates on append', async () => {
    const { feed, get, publish } = setup()
    const { main, overlay } = await mountChart(
      <TradingChart
        datafeed={feed}
        defaultInterval="1m"
        defaultIndicators={[
          {
            instanceId: 'sma-history',
            definitionId: 'sma',
            inputs: { period: 9 },
          },
        ]}
      />,
    )
    await waitFor(() => expect(candleCount(contexts.get(main))).toBe(650))
    const indicatorLine = () =>
      lastFrame(contexts.get(main)).filter(
        (call) =>
          (call.op === 'moveTo' || call.op === 'lineTo') &&
          call.style.strokeStyle === '#2962ff',
      )
    await waitFor(() => expect(indicatorLine().length).toBeGreaterThan(0))
    drag(overlay, 200)
    await waitFor(() => expect(get.mock.calls.length).toBe(2))
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/1300 bars/),
    )
    await waitFor(() => expect(indicatorLine().length).toBeGreaterThan(0))
    drag(overlay, 120)
    await nextFrame(main)
    const labels = () =>
      lastFrame(contexts.get(main))
        .filter((c) => c.op === 'fillText' && c.args[2] === PLOT_HEIGHT - 21)
        .map((c) => c.args)
    const before = labels()
    expect(before.length).toBeGreaterThan(0)
    publish({
      time: Math.floor(Date.now() / 60000) * 60000 + 60000,
      open: 10,
      high: 16,
      low: 8,
      close: 14,
      volume: 99000,
    })
    await nextFrame(main)
    expect(labels()).toEqual(before)
  })

  it('requests a longer range and keeps the preset on a live tick', async () => {
    const { feed, publish } = setup()
    const { main } = await mountChart(
      <TradingChart datafeed={feed} defaultInterval="1m" />,
    )
    const day = screen.getByRole('button', {
      name: '1 day in 1 minute intervals',
    })
    fireEvent.click(day)
    await waitFor(() =>
      expect(candleCount(contexts.get(main))).toBeGreaterThan(1400),
    )
    publish({
      time: Math.floor(Date.now() / 60000) * 60000 + 60000,
      open: 10,
      high: 16,
      low: 8,
      close: 14,
      volume: 99000,
    })
    expect(day).toHaveAttribute('aria-pressed', 'true')
  })

  it('never substitutes demo data for a failed symbol', async () => {
    const { feed, ready, subscribe } = setup()
    await mountChart(<TradingChart datafeed={feed} symbol="UNKNOWN" />)
    expect(ready).toHaveBeenCalledOnce()
    expect(subscribe).not.toHaveBeenCalled()
    expect(screen.getByRole('img')).toHaveAccessibleName(/UNKNOWN .* 0 bars/)
  })
})

describe('TradingChart symbol search', () => {
  it('searches, resolves and replaces the active symbol', async () => {
    const onSymbolChange = vi.fn<(symbol: string) => void>()
    const symbols: Record<string, SymbolInfo> = {
      DEMO: {
        symbol: 'DEMO',
        description: 'Demo',
        exchange: 'Synthetic',
        type: 'stock',
        timezone: 'UTC',
        session: '24x7',
        priceScale: 100,
        minMove: 1,
      },
      ACME: {
        symbol: 'ACME',
        description: 'Acme Corp',
        exchange: 'XNAS',
        type: 'stock',
        timezone: 'UTC',
        session: '24x7',
        priceScale: 100,
        minMove: 1,
      },
    }
    const base = Date.UTC(2026, 0, 1)
    const datafeed: Datafeed = {
      onReady: async () => ({ baseInterval: '1m' }),
      searchSymbols: vi.fn(async () => [symbols.ACME]),
      resolveSymbol: vi.fn(async (symbol) => {
        const result = symbols[symbol]
        if (!result) throw new Error('unknown symbol')
        return result
      }),
      getBars: vi.fn(async () => ({
        bars: Array.from({ length: 3 }, (_, index) => ({
          time: base + index * 60_000,
          open: 20 + index,
          high: 22 + index,
          low: 19 + index,
          close: 21 + index,
          volume: 100,
        })),
        noData: true,
      })),
      subscribeBars: () => {},
      unsubscribeBars: () => {},
    }
    const { container } = await mountChart(
      <TradingChart
        datafeed={datafeed}
        defaultInterval="1m"
        onSymbolChange={onSymbolChange}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/3 bars/),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Symbol search' }))
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search symbols' }),
      {
        target: { value: 'acme' },
      },
    )
    fireEvent.click(
      await screen.findByRole('button', { name: /ACME Acme Corp XNAS/ }),
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/ACME .* 3 bars/),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(container.querySelector('.tc-legend')).toHaveTextContent('Acme Corp')
    expect(container.querySelector('.tc-legend')).toHaveTextContent('XNAS')
    expect(datafeed.resolveSymbol).toHaveBeenLastCalledWith('ACME')
    expect(onSymbolChange).toHaveBeenCalledExactlyOnceWith('ACME')
  })

  it('synchronizes selected symbols through each panel feed and keeps local settings', async () => {
    const source = createComparisonDatafeed()
    const receiver = createComparisonDatafeed()
    const view = render(
      <TradingChartGrid defaultLayout="twoColumns" syncSymbol>
        <TradingChart
          datafeed={source.feed}
          symbol="DEMO"
          defaultInterval="1m"
        />
        <TradingChart
          datafeed={receiver.feed}
          symbol="DEMO"
          defaultInterval="5m"
          defaultChartStyle="line"
        />
      </TradingChartGrid>,
    )
    const panels = view.container.querySelectorAll<HTMLElement>(
      '.tc-chart-grid__panel',
    )
    const sourcePanel = within(panels[0]!)
    const receiverPanel = within(panels[1]!)
    await waitFor(() => {
      expect(sourcePanel.getByRole('img')).toHaveAccessibleName(/DEMO 1m/)
      expect(receiverPanel.getByRole('img')).toHaveAccessibleName(/DEMO 5m/)
    })
    fireEvent.click(sourcePanel.getByRole('button', { name: 'Symbol search' }))
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search symbols' }),
      { target: { value: 'alt' } },
    )
    fireEvent.click(
      await screen.findByRole('button', { name: /ALT Alternative Co/ }),
    )
    await waitFor(() => {
      expect(sourcePanel.getByRole('img')).toHaveAccessibleName(/ALT 1m/)
      expect(receiverPanel.getByRole('img')).toHaveAccessibleName(/ALT 5m/)
    })
    expect(source.resolveSymbol).toHaveBeenLastCalledWith('ALT')
    expect(receiver.resolveSymbol).toHaveBeenLastCalledWith('ALT')
    expect(
      receiverPanel.getByRole('button', { name: 'Chart style: Line' }),
    ).toBeInTheDocument()
    expect(
      receiverPanel.getByRole('button', { name: '5 minutes' }),
    ).toBeInTheDocument()

    view.rerender(
      <TradingChartGrid defaultLayout="twoColumns" syncSymbol>
        <TradingChart
          datafeed={source.feed}
          symbol="DEMO"
          defaultInterval="1m"
        />
        <TradingChart
          datafeed={receiver.feed}
          symbol="MAIN"
          defaultInterval="5m"
          defaultChartStyle="line"
        />
      </TradingChartGrid>,
    )
    await waitFor(() =>
      expect(receiverPanel.getByRole('img')).toHaveAccessibleName(/MAIN 5m/),
    )
    expect(sourcePanel.getByRole('img')).toHaveAccessibleName(/ALT 1m/)
  })

  it('does not sync a symbol into a static-data panel', async () => {
    const source = createComparisonDatafeed()
    const staticFeed = createComparisonDatafeed()
    const view = render(
      <TradingChartGrid defaultLayout="twoColumns" syncSymbol>
        <TradingChart
          datafeed={source.feed}
          symbol="DEMO"
          defaultInterval="1m"
        />
        <TradingChart data={data} datafeed={staticFeed.feed} symbol="ACME" />
      </TradingChartGrid>,
    )
    const panels = view.container.querySelectorAll<HTMLElement>(
      '.tc-chart-grid__panel',
    )
    const sourcePanel = within(panels[0]!)
    const staticPanel = within(panels[1]!)
    await waitFor(() =>
      expect(sourcePanel.getByRole('img')).toHaveAccessibleName(/DEMO 1m/),
    )
    fireEvent.click(sourcePanel.getByRole('button', { name: 'Symbol search' }))
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search symbols' }),
      { target: { value: 'alt' } },
    )
    fireEvent.click(
      await screen.findByRole('button', { name: /ALT Alternative Co/ }),
    )
    await waitFor(() =>
      expect(sourcePanel.getByRole('img')).toHaveAccessibleName(/ALT 1m/),
    )
    expect(staticPanel.getByRole('img')).toHaveAccessibleName(/ACME/)
    expect(staticFeed.resolveSymbol).not.toHaveBeenCalled()
  })

  it('keeps a controlled symbol selection on the prop until the parent updates it', async () => {
    const feed = createComparisonDatafeed()
    const onSymbolChange = vi.fn<(symbol: string) => void>()
    const view = await mountChart(
      <TradingChart
        datafeed={feed.feed}
        symbol="DEMO"
        defaultInterval="1m"
        onSymbolChange={onSymbolChange}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1m/),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Symbol search' }))
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search symbols' }),
      {
        target: { value: 'alt' },
      },
    )
    fireEvent.click(
      await screen.findByRole('button', { name: /ALT Alternative Co/ }),
    )
    expect(onSymbolChange).toHaveBeenCalledExactlyOnceWith('ALT')
    expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1m/)
    expect(feed.resolveSymbol).not.toHaveBeenCalledWith('ALT')

    view.rerender(
      <TradingChart
        datafeed={feed.feed}
        symbol="ALT"
        defaultInterval="1m"
        onSymbolChange={onSymbolChange}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/ALT 1m/),
    )
    expect(onSymbolChange).toHaveBeenCalledExactlyOnceWith('ALT')
  })

  it('requests a controlled grid receiver symbol and waits for its prop', async () => {
    const source = createComparisonDatafeed()
    const receiver = createComparisonDatafeed()
    const onSymbolChange = vi.fn<(symbol: string) => void>()
    const view = render(
      <TradingChartGrid defaultLayout="twoColumns" syncSymbol>
        <TradingChart datafeed={source.feed} defaultInterval="1m" />
        <TradingChart
          datafeed={receiver.feed}
          symbol="DEMO"
          onSymbolChange={onSymbolChange}
          defaultInterval="5m"
        />
      </TradingChartGrid>,
    )
    const panels = view.container.querySelectorAll<HTMLElement>(
      '.tc-chart-grid__panel',
    )
    const sourcePanel = within(panels[0]!)
    const receiverPanel = within(panels[1]!)
    await waitFor(() => {
      expect(sourcePanel.getByRole('img')).toHaveAccessibleName(/DEMO 1m/)
      expect(receiverPanel.getByRole('img')).toHaveAccessibleName(/DEMO 5m/)
    })
    fireEvent.click(sourcePanel.getByRole('button', { name: 'Symbol search' }))
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search symbols' }),
      {
        target: { value: 'alt' },
      },
    )
    fireEvent.click(
      await screen.findByRole('button', { name: /ALT Alternative Co/ }),
    )
    await waitFor(() =>
      expect(onSymbolChange).toHaveBeenCalledExactlyOnceWith('ALT'),
    )
    expect(sourcePanel.getByRole('img')).toHaveAccessibleName(/ALT 1m/)
    expect(receiverPanel.getByRole('img')).toHaveAccessibleName(/DEMO 5m/)

    view.rerender(
      <TradingChartGrid defaultLayout="twoColumns" syncSymbol>
        <TradingChart datafeed={source.feed} defaultInterval="1m" />
        <TradingChart
          datafeed={receiver.feed}
          symbol="ALT"
          onSymbolChange={onSymbolChange}
          defaultInterval="5m"
        />
      </TradingChartGrid>,
    )
    await waitFor(() =>
      expect(receiverPanel.getByRole('img')).toHaveAccessibleName(/ALT 5m/),
    )
    expect(sourcePanel.getByRole('img')).toHaveAccessibleName(/ALT 1m/)
  })

  it('requests controlled symbol changes when restoring a different-symbol layout', async () => {
    const feed = createComparisonDatafeed()
    const onSymbolChange = vi.fn<(symbol: string) => void>()
    const storage = createLayoutStorage([
      savedLayout('alt-layout', 'ALT layout', {
        symbol: 'ALT',
        interval: '5m',
        chartStyle: 'line',
      }),
    ])
    const view = await mountChart(
      <TradingChart
        datafeed={feed.feed}
        symbol="DEMO"
        defaultInterval="1m"
        onSymbolChange={onSymbolChange}
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1m/),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout ALT layout' }),
    )
    await waitFor(() =>
      expect(onSymbolChange).toHaveBeenCalledExactlyOnceWith('ALT'),
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Update the controlled symbol prop',
    )
    expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1m/)
    expect(
      screen.getByRole('button', { name: 'Chart style: Candles' }),
    ).toBeInTheDocument()

    view.rerender(
      <TradingChart
        datafeed={feed.feed}
        symbol="ALT"
        defaultInterval="1m"
        onSymbolChange={onSymbolChange}
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/ALT 1m/),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Load layout ALT layout' }),
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/ALT 5m/),
    )
    expect(
      screen.getByRole('button', { name: 'Chart style: Line' }),
    ).toBeInTheDocument()
  })

  it('adds multiple Compare series on a percentage scale and removes only one', async () => {
    const { feed, getBars, resolveSymbol, subscribeBars, unsubscribeBars } =
      createComparisonDatafeed()
    const streams = new Map<
      string,
      Array<{
        id: string
        onBar: (next: Bar) => void
        onStatus: (status: DatafeedStreamStatus) => void
      }>
    >()
    subscribeBars.mockImplementation((info, onBar, id, onStatus) => {
      if (!onStatus) throw new Error('status callback is required')
      const symbolStreams = streams.get(info.symbol) ?? []
      symbolStreams.push({ id, onBar, onStatus })
      streams.set(info.symbol, symbolStreams)
      onStatus('connected')
    })
    const { container } = await mountChart(
      <TradingChart datafeed={feed} defaultInterval="1m" />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1m.*3 bars/),
    )

    const addComparison = async (query: string, resultName: RegExp) => {
      fireEvent.click(screen.getByRole('button', { name: 'Compare' }))
      const dialog = await screen.findByRole('dialog', {
        name: 'Compare symbols',
      })
      fireEvent.change(
        within(dialog).getByRole('searchbox', {
          name: 'Search comparison symbols',
        }),
        { target: { value: query } },
      )
      fireEvent.click(
        await within(dialog).findByRole('button', { name: resultName }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Compare symbols' }),
        ).toBeNull(),
      )
    }

    await addComparison('comp', /COMP Comparison Co TEST/)
    await waitFor(() => expect(screen.getByText('+20.00%')).toBeInTheDocument())
    expect(
      screen.getByRole('group', { name: 'DEMO chart' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Percent scale' }),
    ).toHaveAttribute('aria-pressed', 'true')

    await addComparison('alt', /ALT Alternative Co TEST/)
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: /Remove .* comparison/ }),
      ).toHaveLength(2),
    )
    await waitFor(() => expect(screen.getAllByText('+20.00%')).toHaveLength(2))
    const swatches = container.querySelectorAll('.tc-comparison-legend__swatch')
    expect(swatches).toHaveLength(2)
    expect(swatches[0]!.getAttribute('style')).not.toBe(
      swatches[1]!.getAttribute('style'),
    )

    const originalComp = streams.get('COMP')![0]!
    const initialAltCount = streams.get('ALT')!.length
    const barsBeforeRetry = getBars.mock.calls.length
    act(() => originalComp.onStatus('disconnected'))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Live updates disconnected',
    )
    expect(screen.getAllByText('+20.00%')).toHaveLength(2)
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry COMP live updates' }),
    )
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    const activeComp = streams.get('COMP')!.at(-1)!
    expect(activeComp.id).not.toBe(originalComp.id)
    expect(unsubscribeBars).toHaveBeenCalledWith(originalComp.id)
    expect(getBars).toHaveBeenCalledTimes(barsBeforeRetry)
    expect(streams.get('ALT')).toHaveLength(initialAltCount)
    act(() => originalComp.onStatus('disconnected'))
    expect(screen.queryByRole('status')).toBeNull()

    await addComparison('comp', /COMP Comparison Co TEST/)
    expect(
      screen.getAllByRole('button', { name: /Remove COMP comparison/ }),
    ).toHaveLength(1)
    expect(
      resolveSymbol.mock.calls.filter(([symbol]) => symbol === 'COMP'),
    ).toHaveLength(1)

    const compareId = streams.get('COMP')?.at(-1)?.id
    expect(compareId).toBeTruthy()
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove COMP comparison' }),
    )
    await waitFor(() =>
      expect(
        unsubscribeBars.mock.calls.filter(([id]) => id === compareId),
      ).toEqual([[compareId]]),
    )
    expect(screen.queryByText('Comparison Co')).toBeNull()
    expect(screen.getByText('Alternative Co')).toBeInTheDocument()
    expect(
      screen.getByRole('group', { name: 'DEMO chart' }),
    ).toBeInTheDocument()
  })

  it('retries comparison connection and history errors independently', async () => {
    const { feed, infos, getBars, resolveSymbol, subscribeBars } =
      createComparisonDatafeed()
    let failCompResolution = true
    resolveSymbol.mockImplementation(async (symbol) => {
      if (symbol === 'COMP' && failCompResolution) {
        failCompResolution = false
        throw new Error('temporary comparison resolution failure')
      }
      const info = infos[symbol]
      if (!info) throw new Error(`Unknown symbol ${symbol}`)
      return info
    })
    let failAltHistory = true
    const getBarsNormally = getBars.getMockImplementation()!
    getBars.mockImplementation(async (info, request) => {
      if (info.symbol === 'ALT' && failAltHistory) {
        failAltHistory = false
        throw new Error('temporary comparison history failure')
      }
      return getBarsNormally(info, request)
    })
    await mountChart(<TradingChart datafeed={feed} defaultInterval="1m" />)
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1m.*3 bars/),
    )

    const addComparison = async (query: string, resultName: RegExp) => {
      fireEvent.click(screen.getByRole('button', { name: 'Compare' }))
      const dialog = await screen.findByRole('dialog', {
        name: 'Compare symbols',
      })
      fireEvent.change(
        within(dialog).getByRole('searchbox', {
          name: 'Search comparison symbols',
        }),
        { target: { value: query } },
      )
      fireEvent.click(
        await within(dialog).findByRole('button', { name: resultName }),
      )
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Compare symbols' }),
        ).toBeNull(),
      )
    }

    await addComparison('alt', /ALT Alternative Co TEST/)
    expect(
      await screen.findByText('Could not load chart history.'),
    ).toBeInTheDocument()
    const altResolutionsBeforeRetry = resolveSymbol.mock.calls.filter(
      ([symbol]) => symbol === 'ALT',
    ).length
    const altSubscriptionsBeforeRetry = subscribeBars.mock.calls.filter(
      ([info]) => info.symbol === 'ALT',
    ).length
    fireEvent.click(screen.getByRole('button', { name: 'Retry ALT history' }))
    await waitFor(() => expect(screen.getByText('+20.00%')).toBeInTheDocument())
    expect(
      getBars.mock.calls.filter(([info]) => info.symbol === 'ALT'),
    ).toHaveLength(2)
    expect(
      resolveSymbol.mock.calls.filter(([symbol]) => symbol === 'ALT'),
    ).toHaveLength(altResolutionsBeforeRetry)
    expect(
      subscribeBars.mock.calls.filter(([info]) => info.symbol === 'ALT'),
    ).toHaveLength(altSubscriptionsBeforeRetry)

    await addComparison('comp', /COMP Comparison Co TEST/)
    expect(
      await screen.findByText('Could not connect to chart data.'),
    ).toBeInTheDocument()
    const demoBarsBeforeCompRetry = getBars.mock.calls.filter(
      ([info]) => info.symbol === 'DEMO',
    ).length
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry COMP connection' }),
    )
    await waitFor(() => expect(screen.getAllByText('+20.00%')).toHaveLength(2))
    expect(
      resolveSymbol.mock.calls.filter(([symbol]) => symbol === 'COMP'),
    ).toHaveLength(2)
    expect(
      getBars.mock.calls.filter(([info]) => info.symbol === 'COMP'),
    ).toHaveLength(1)
    expect(
      getBars.mock.calls.filter(([info]) => info.symbol === 'ALT'),
    ).toHaveLength(2)
    expect(
      getBars.mock.calls.filter(([info]) => info.symbol === 'DEMO'),
    ).toHaveLength(demoBarsBeforeCompRetry)
    expect(
      screen.getByRole('group', { name: 'DEMO chart' }),
    ).toBeInTheDocument()
  })

  it('retains comparisons and refreshes their sessions when the primary symbol changes', async () => {
    const { feed, resolveSymbol, subscribeBars, unsubscribeBars } =
      createComparisonDatafeed()
    await mountChart(<TradingChart datafeed={feed} defaultInterval="1m" />)
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1m.*3 bars/),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Compare' }))
    const compareDialog = await screen.findByRole('dialog', {
      name: 'Compare symbols',
    })
    fireEvent.change(
      within(compareDialog).getByRole('searchbox', {
        name: 'Search comparison symbols',
      }),
      { target: { value: 'comp' } },
    )
    fireEvent.click(
      await within(compareDialog).findByRole('button', {
        name: /COMP Comparison Co TEST/,
      }),
    )
    await waitFor(() => expect(screen.getByText('+20.00%')).toBeInTheDocument())
    const originalCompareId = subscribeBars.mock.calls.find(
      ([info]) => info.symbol === 'COMP',
    )?.[2]
    expect(originalCompareId).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Symbol search' }))
    const symbolDialog = await screen.findByRole('dialog', {
      name: 'Symbol search',
    })
    fireEvent.change(
      within(symbolDialog).getByRole('searchbox', { name: 'Search symbols' }),
      { target: { value: 'main' } },
    )
    fireEvent.click(
      await within(symbolDialog).findByRole('button', {
        name: /MAIN Main Index TEST/,
      }),
    )
    await waitFor(() =>
      expect(
        screen.getByRole('group', { name: 'MAIN chart' }),
      ).toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(
        resolveSymbol.mock.calls.filter(([symbol]) => symbol === 'COMP'),
      ).toHaveLength(2),
    )
    expect(screen.getByText('+20.00%')).toBeInTheDocument()
    expect(unsubscribeBars).toHaveBeenCalledWith(originalCompareId)
    expect(
      unsubscribeBars.mock.calls.filter(([id]) => id === originalCompareId),
    ).toEqual([[originalCompareId]])
    expect(
      subscribeBars.mock.calls.filter(([info]) => info.symbol === 'COMP'),
    ).toHaveLength(2)
  })

  it('keeps explicit symbol labels ahead of resolved feed metadata', async () => {
    const datafeed = createSyntheticDatafeed()
    const { container } = await mountChart(
      <TradingChart
        datafeed={datafeed}
        symbolDescription="Local name"
        exchange="Local"
      />,
    )
    await waitFor(() =>
      expect(container.querySelector('.tc-legend')).toHaveTextContent(
        'Local name',
      ),
    )
    expect(container.querySelector('.tc-legend')).toHaveTextContent('Local')
  })
})

describe('TradingChart active indicators', () => {
  it('applies indicator templates as fresh instances through the controlled callback', async () => {
    const records: IndicatorTemplateRecord[] = [
      {
        id: 'template-momentum',
        name: 'Momentum',
        updatedAt: 1,
        indicators: [
          { definitionId: 'sma', inputs: { period: 5 } },
          { definitionId: 'sma', inputs: { period: 20 } },
          {
            definitionId: 'stochastic',
            inputs: { lookback: 10, kSmoothing: 2, dSmoothing: 4 },
          },
        ],
      },
    ]
    const storage = createIndicatorTemplateStorage(records)
    const onIndicatorsChange =
      vi.fn<(next: readonly IndicatorConfig[]) => void>()
    const props = {
      data: series(40),
      indicators: [] as readonly IndicatorConfig[],
      onIndicatorsChange,
      indicatorTemplateStorage: storage,
    }
    const view = await mountChart(<TradingChart {...props} />)
    const trigger = screen.getByRole('button', { name: 'Indicator templates' })
    await waitFor(() =>
      expect(trigger).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(trigger)
    const dialog = await screen.findByRole('dialog', {
      name: 'Indicator templates',
    })
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Apply template Momentum' }),
    )
    await waitFor(() => expect(onIndicatorsChange).toHaveBeenCalledOnce())
    const applied = onIndicatorsChange.mock.calls[0]![0]
    expect(applied.map(({ definitionId }) => definitionId)).toEqual([
      'sma',
      'sma',
      'stochastic',
    ])
    expect(new Set(applied.map(({ instanceId }) => instanceId)).size).toBe(3)
    expect(applied.slice(0, 2).map(({ inputs }) => inputs.period)).toEqual([
      5, 20,
    ])
    expect(applied[2]?.inputs).toEqual({
      lookback: 10,
      kSmoothing: 2,
      dSmoothing: 4,
    })
    expect(
      screen.queryByRole('group', { name: 'Active indicators' }),
    ).toBeNull()

    view.rerender(<TradingChart {...props} indicators={applied} />)
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: 'Settings for Moving Average' }),
      ).toHaveLength(2),
    )
    expect(
      await screen.findByRole('button', {
        name: 'Settings for Stochastic Oscillator',
      }),
    ).toBeInTheDocument()
  })

  it('recalculates from live source bars without following the visual candle transformation', async () => {
    const firstTime = Math.floor(Date.now() / 60_000) * 60_000 - 60_000
    const first: Bar = {
      time: firstTime,
      open: 10,
      high: 12,
      low: 9,
      close: 11,
      volume: 10,
    }
    const latest: Bar = {
      time: firstTime + 60_000,
      open: 11,
      high: 13,
      low: 10,
      close: 12,
      volume: 20,
    }
    let publish: (bar: Bar) => void = () => {}
    const info: SymbolInfo = {
      symbol: 'DEMO',
      description: 'Demo',
      exchange: 'Synthetic',
      type: 'stock',
      timezone: 'UTC',
      session: '24x7',
      priceScale: 100,
      minMove: 1,
    }
    const datafeed: Datafeed = {
      onReady: async () => ({ baseInterval: '1m' }),
      searchSymbols: async () => [],
      resolveSymbol: async () => info,
      getBars: async () => ({ bars: [first, latest], noData: true }),
      subscribeBars: (_info, onBar) => {
        publish = onBar
      },
      unsubscribeBars: () => {},
    }
    const defaultIndicators = [
      { instanceId: 'sma-one', definitionId: 'sma', inputs: { period: 1 } },
    ]
    const { main, container } = await mountChart(
      <TradingChart
        datafeed={datafeed}
        defaultInterval="1m"
        defaultIndicators={defaultIndicators}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/2 bars/),
    )
    const blueLine = () =>
      lastFrame(contexts.get(main))
        .filter(
          (call) =>
            (call.op === 'moveTo' || call.op === 'lineTo') &&
            call.style.strokeStyle === '#2962ff',
        )
        .map((call) => call.args)
    await waitFor(() => expect(blueLine().length).toBeGreaterThan(0))
    const original = blueLine()
    expect(original.length).toBeGreaterThan(0)
    act(() => publish({ ...latest, high: 21, close: 20, volume: 99 }))
    await waitFor(() => expect(blueLine()).not.toEqual(original))
    fireEvent.click(
      screen.getByRole('button', { name: 'Chart style: Candles' }),
    )
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Heikin Ashi' }))
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(
        /Heikin Ashi chart with 2 bars/,
      ),
    )
    expect(blueLine().length).toBeGreaterThan(0)
    expect(container.querySelector('.tc-legend')).toHaveTextContent('Volume99')
  })

  it('filters regular minutes in the exchange zone while timezone selection only reformats labels', async () => {
    const marketInfo: SymbolInfo = {
      symbol: 'DEMO',
      description: 'Example',
      exchange: 'XNAS',
      type: 'stock',
      timezone: 'America/New_York',
      session: '0930-1600:23456',
      extendedSession: '0400-2000:23456',
      priceScale: 100,
      minMove: 1,
    }
    const minuteBar = (iso: string, close: number): Bar => ({
      time: Date.parse(iso),
      open: close,
      high: close + 1,
      low: close - 1,
      close,
      volume: 1,
    })
    const feedBars = [
      minuteBar('2026-01-05T08:59:00Z', 1),
      minuteBar('2026-01-05T09:00:00Z', 2),
      minuteBar('2026-01-05T14:29:00Z', 5),
      minuteBar('2026-01-05T14:30:00Z', 10),
      minuteBar('2026-01-05T14:31:00Z', 12),
      minuteBar('2026-01-05T20:59:00Z', 20),
      minuteBar('2026-01-05T21:00:00Z', 25),
      minuteBar('2026-01-06T01:00:00Z', 30),
    ]
    const tokyoInfo = {
      ...marketInfo,
      symbol: 'ACME',
      timezone: 'Asia/Tokyo',
      session: '24x7',
      exchange: 'XTKS',
    }
    const datafeed: Datafeed = {
      onReady: async () => ({ baseInterval: '1m' }),
      searchSymbols: async () => [],
      resolveSymbol: vi.fn(async (requested) =>
        requested === 'ACME' ? tokyoInfo : marketInfo,
      ),
      getBars: vi.fn(async () => ({ bars: feedBars, noData: true })),
      subscribeBars: vi.fn(),
      unsubscribeBars: vi.fn(),
    }
    const props = {
      datafeed,
      defaultInterval: '1m',
      defaultIndicators: [
        {
          instanceId: 'sma-session',
          definitionId: 'sma',
          inputs: { period: 1 },
        },
      ],
    } as const
    const { container, rerender } = await mountChart(
      <TradingChart {...props} symbol="DEMO" />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/3 bars/),
    )
    const sma = () =>
      screen.getByRole('group', { name: 'Moving Average values' }).textContent
    await waitFor(() => expect(sma()).toContain('20.00'))
    fireEvent.click(screen.getByRole('button', { name: 'Session' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Extended' }),
    )
    expect(screen.queryByRole('menu')).toBeNull()
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/6 bars/),
    )
    await waitFor(() => expect(sma()).toContain('25.00'))
    expect(datafeed.getBars).toHaveBeenCalledOnce()
    expect(datafeed.subscribeBars).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole('button', { name: 'Session' }))
    await screen.findByRole('menu', { name: 'Session' })
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Regular' }),
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Session' })).toHaveTextContent(
        'Regular',
      ),
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/3 bars/),
    )
    await waitFor(() => expect(sma()).toContain('20.00'))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Timezone' }),
      ).toHaveTextContent('America/New_York'),
    )

    rerender(<TradingChart {...props} symbol="ACME" />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Timezone' }),
      ).toHaveTextContent('Asia/Tokyo'),
    )
    rerender(<TradingChart {...props} symbol="DEMO" />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Timezone' }),
      ).toHaveTextContent('America/New_York'),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Timezone' }))
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search time zones' }),
      {
        target: { value: 'Asia/Tokyo' },
      },
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Asia/Tokyo' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Session' }))
    const sessionMenu = await screen.findByRole('menu', { name: 'Session' })
    expect(within(sessionMenu).getAllByRole('menuitemradio')).toHaveLength(2)
    fireEvent.keyDown(sessionMenu, { key: 'Escape' })
    expect(screen.getByRole('button', { name: 'Timezone' })).toHaveTextContent(
      'Asia/Tokyo',
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/3 bars/),
    )
    rerender(<TradingChart {...props} symbol="ACME" />)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Timezone' }),
      ).toHaveTextContent('Asia/Tokyo'),
    )
    expect(screen.getByRole('img')).toHaveAccessibleName(/8 bars/)
    expect(container.querySelector('.tc-chart')).toBeInTheDocument()
    expect(datafeed.getBars).toHaveBeenCalledTimes(4)
    expect(datafeed.subscribeBars).toHaveBeenCalledTimes(4)
  })
})

describe('TradingChart marks', () => {
  it('requests and renders supported bar and time-scale marks without re-fetching on display changes', async () => {
    const info: SymbolInfo = {
      symbol: 'DEMO',
      description: 'Events demo',
      exchange: 'EX',
      type: 'stock',
      timezone: 'America/New_York',
      session: '24x7',
      priceScale: 100,
      minMove: 1,
    }
    const eventEnd = Math.floor(Date.now() / 60_000) * 60_000
    const eventBars = Array.from({ length: 4 }, (_, index) => {
      const close = 20 + index
      return {
        time: eventEnd - (3 - index) * 60_000,
        open: close,
        high: close + 1,
        low: close - 1,
        close,
        volume: 1,
      }
    })
    const getMarks = vi.fn(
      async (
        _symbol: SymbolInfo,
        _request: MarkRequest,
      ): Promise<readonly ChartMark[]> => [
        {
          id: 'earnings',
          time: eventBars[1]!.time,
          label: 'E',
          color: '#f0a000',
          text: ['Quarterly earnings'],
        },
        {
          id: 'unmatched',
          time: eventBars[1]!.time + 1,
          label: 'X',
          color: '#f23645',
          text: ['Not aligned to a bar'],
        },
      ],
    )
    const getTimescaleMarks = vi.fn(
      async (
        _symbol: SymbolInfo,
        _request: MarkRequest,
      ): Promise<readonly TimescaleMark[]> => [
        {
          id: 'dividend',
          time: eventBars[2]!.time + 30_000,
          label: 'D',
          color: '#2962ff',
          shape: 'diamond',
          tooltip: ['Cash dividend'],
        },
      ],
    )
    const feed: Datafeed = {
      async onReady() {
        return {
          baseInterval: '1m',
          supportsMarks: true,
          supportsTimescaleMarks: true,
        }
      },
      async searchSymbols() {
        return []
      },
      async resolveSymbol() {
        return info
      },
      async getBars() {
        return { bars: eventBars, noData: true }
      },
      getMarks,
      getTimescaleMarks,
      subscribeBars() {},
      unsubscribeBars() {},
    }
    const props = { datafeed: feed, defaultInterval: '1m' } as const
    const { container, main, rerender } = await mountChart(
      <TradingChart {...props} />,
    )
    await waitFor(() =>
      expect(
        container.querySelector('[data-mark-id="earnings"]'),
      ).toBeInTheDocument(),
    )
    expect(
      container.querySelector('[data-mark-id="unmatched"]'),
    ).toHaveAttribute('hidden')
    expect(
      container.querySelector('[data-mark-id="dividend"]'),
    ).toHaveAttribute('data-shape', 'diamond')
    expect(getMarks).toHaveBeenCalledOnce()
    expect(getTimescaleMarks).toHaveBeenCalledOnce()
    expect(getMarks.mock.calls[0]?.[1].interval).toBe('1m')

    const earningsNode = container.querySelector('[data-mark-id="earnings"]')
    await waitFor(() => expect(earningsNode).not.toHaveAttribute('hidden'))
    const earnings = screen.getByRole('button', { name: /E event at/ })
    const chartLabel = screen.getByRole('img').getAttribute('aria-label')
    const canvasCalls = contexts.get(main)!.calls.length
    fireEvent.click(earnings)
    expect(
      await screen.findByRole('dialog', { name: 'E event details' }),
    ).toHaveTextContent('Quarterly earnings')
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', chartLabel)
    expect(contexts.get(main)!.calls).toHaveLength(canvasCalls)
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'E event details' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(earnings).toHaveFocus())

    fireEvent.click(earnings)
    await screen.findByRole('dialog', { name: 'E event details' })
    fireEvent.pointerDown(document.body)
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'E event details' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(earnings).toHaveFocus())

    fireEvent.click(screen.getByRole('button', { name: 'Timezone' }))
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search time zones' }),
      { target: { value: 'Asia/Tokyo' } },
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Asia/Tokyo' }))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Timezone' }),
      ).toHaveTextContent('Asia/Tokyo'),
    )
    rerender(<TradingChart {...props} theme="dark" />)
    await waitFor(() =>
      expect(container.querySelector('.tc-chart')).toHaveClass(
        'tc-chart--dark',
      ),
    )
    expect(getMarks).toHaveBeenCalledOnce()
    expect(getTimescaleMarks).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Ray' }))
    await waitFor(() => expect(earnings).toBeDisabled())
    fireEvent.click(earnings)
    expect(screen.queryByRole('dialog', { name: 'E event details' })).toBeNull()
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', chartLabel)
  })
})

describe('TradingChart snapshots', () => {
  it('copies a PNG snapshot and keeps the chart state unchanged', async () => {
    const write = vi.fn<Clipboard['write']>().mockResolvedValue(undefined)
    const browser = mockSnapshotBrowser(write)
    try {
      await mountChart(<TradingChart data={series(5)} defaultInterval="1h" />)
      const image = screen.getByRole('img')
      const accessibleName = image.getAttribute('aria-label')
      const snapshotButton = screen.getByRole('button', { name: 'Snapshot' })
      await waitFor(() =>
        expect(snapshotButton).not.toHaveAttribute('aria-disabled', 'true'),
      )
      fireEvent.click(snapshotButton)
      const menu = await screen.findByRole('menu', { name: 'Snapshot options' })
      fireEvent.click(
        within(menu).getByRole('menuitem', { name: 'Copy image' }),
      )
      await screen.findByRole('status')
      expect(write).toHaveBeenCalledOnce()
      const [item] = write.mock.calls[0]![0]
      expect(item).toBeInstanceOf(browser.FakeClipboardItem)
      expect(
        (item as unknown as { data: Record<string, Blob> }).data['image/png'],
      ).toBe(browser.blob)
      expect(screen.getByRole('img')).toHaveAttribute(
        'aria-label',
        accessibleName,
      )
    } finally {
      browser.restore()
    }
  })

  it('reports clipboard failures without changing the chart', async () => {
    const write = vi
      .fn<Clipboard['write']>()
      .mockRejectedValue(new Error('permission denied'))
    const browser = mockSnapshotBrowser(write)
    try {
      await mountChart(<TradingChart data={series(5)} defaultInterval="1h" />)
      const accessibleName = screen.getByRole('img').getAttribute('aria-label')
      const snapshotButton = screen.getByRole('button', { name: 'Snapshot' })
      await waitFor(() =>
        expect(snapshotButton).not.toHaveAttribute('aria-disabled', 'true'),
      )
      fireEvent.click(snapshotButton)
      const menu = await screen.findByRole('menu', { name: 'Snapshot options' })
      fireEvent.click(
        within(menu).getByRole('menuitem', { name: 'Copy image' }),
      )
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Could not copy the chart image.',
      )
      expect(screen.getByRole('img')).toHaveAttribute(
        'aria-label',
        accessibleName,
      )
    } finally {
      browser.restore()
    }
  })
})

describe('TradingChart data export', () => {
  it('downloads loaded source bars through the plot menu, even for Renko', async () => {
    const browser = mockCsvBrowser()
    const source = [10, 12, 14, 10, 4].map((close, index) => ({
      time: END - (4 - index) * HOUR,
      open: close,
      high: close + 1,
      low: close - 1,
      close,
      volume: index + 1,
    }))
    try {
      const { overlay } = await mountChart(
        <TradingChart
          data={source}
          defaultInterval="1h"
          defaultChartStyle="renko"
        />,
      )
      const image = screen.getByRole('img')
      const accessibleName = image.getAttribute('aria-label')
      fireEvent.contextMenu(overlay, { clientX: 300, clientY: 200 })
      fireEvent.click(
        screen.getByRole('menuitem', { name: 'Export chart data' }),
      )
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Chart data downloaded.',
      )
      expect(image).toHaveAttribute('aria-label', accessibleName)
      await waitFor(() => expect(browser.blobs).toHaveLength(1))
      const csv = await browser.blobs[0]!.text()
      expect(csv.split('\r\n')).toHaveLength(source.length + 1)
      expect(csv).toContain('time,open,high,low,close,volume')
      expect(csv).toContain(new Date(source[0]!.time).toISOString())
      expect(browser.filenames[0]).toMatch(/^DEMO_1h_.*_data\.csv$/)
      await waitFor(() =>
        expect(browser.revokeObjectURL).toHaveBeenCalledWith('blob:chart-data'),
      )
    } finally {
      browser.restore()
    }
  })

  it('exports only source bars through the replay cursor from Quick Search', async () => {
    const browser = mockCsvBrowser()
    const source = series(40)
    try {
      const { overlay } = await mountChart(
        <TradingChart data={source} defaultInterval="1h" />,
      )
      fireEvent.click(screen.getByRole('button', { name: 'Bar Replay' }))
      fireEvent.pointerDown(overlay, {
        button: 0,
        pointerType: 'mouse',
        clientX: 300,
        clientY: 200,
      })
      fireEvent.pointerUp(overlay, {
        button: 0,
        pointerType: 'mouse',
        clientX: 300,
        clientY: 200,
      })
      const replayPosition = await screen.findByLabelText('Replay position')
      const sourceBarsThroughCursor = Number(
        /^(\d+)\//.exec(replayPosition.textContent ?? '')?.[1],
      )
      expect(sourceBarsThroughCursor).toBeGreaterThan(0)

      fireEvent.click(screen.getByRole('button', { name: 'Quick search' }))
      fireEvent.change(
        screen.getByRole('searchbox', {
          name: 'Search drawings, settings and functions',
        }),
        { target: { value: 'export chart data' } },
      )
      fireEvent.click(screen.getByRole('option', { name: 'Export chart data' }))
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Chart data downloaded.',
      )
      await waitFor(() => expect(browser.blobs).toHaveLength(1))
      const csv = await browser.blobs[0]!.text()
      expect(csv.split('\r\n')).toHaveLength(sourceBarsThroughCursor + 1)
      expect(csv).toContain(
        new Date(source[sourceBarsThroughCursor - 1]!.time).toISOString(),
      )
      expect(csv).not.toContain(new Date(source.at(-1)!.time).toISOString())
      await waitFor(() =>
        expect(browser.revokeObjectURL).toHaveBeenCalledWith('blob:chart-data'),
      )
    } finally {
      browser.restore()
    }
  })

  it('reports browser download failure without changing chart state', async () => {
    const browser = mockCsvBrowser(true)
    try {
      await mountChart(<TradingChart data={series(5)} />)
      const image = screen.getByRole('img')
      const accessibleName = image.getAttribute('aria-label')
      fireEvent.contextMenu(
        document.querySelector('canvas.tc-chart__overlay')!,
        { clientX: 300, clientY: 200 },
      )
      fireEvent.click(
        screen.getByRole('menuitem', { name: 'Export chart data' }),
      )
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Could not download chart data.',
      )
      expect(image).toHaveAttribute('aria-label', accessibleName)
    } finally {
      browser.restore()
    }
  })
})

describe('TradingChart layouts', () => {
  it('saves chart settings, indicators and drawings without market bars', async () => {
    const records: ChartLayoutRecord[] = []
    const storage: LayoutStorage = {
      async list() {
        return records.map(({ id, name, updatedAt }) => ({
          id,
          name,
          updatedAt,
        }))
      },
      async get(id) {
        return records.find((record) => record.id === id) ?? null
      },
      async save(record) {
        const index = records.findIndex(({ id }) => id === record.id)
        if (index === -1) records.push(record)
        else records[index] = record
      },
      async delete(id) {
        const index = records.findIndex((record) => record.id === id)
        if (index !== -1) records.splice(index, 1)
      },
    }
    const { overlay } = await mountChart(
      <TradingChart
        data={series(10)}
        defaultChartStyle="area"
        defaultIndicators={[
          {
            instanceId: 'sma-layout',
            definitionId: 'sma',
            inputs: { length: 3 },
          },
        ]}
        theme="dark"
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Horizontal line' }),
    )
    fireEvent.pointerDown(overlay, { button: 0, clientX: 260, clientY: 140 })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Horizontal line 1/ }),
    ).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Analysis' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    const saved = records[0]!
    const layout = parseLayoutState(saved.content)
    expect(saved.name).toBe('Analysis')
    expect(layout).toMatchObject({
      symbol: 'DEMO',
      interval: '1h',
      chartStyle: 'area',
      theme: 'dark',
      indicators: [{ definitionId: 'sma' }],
      drawings: [{ type: 'horizontalLine' }],
    })
    expect(JSON.parse(saved.content)).not.toHaveProperty('bars')
  })

  it('saves and restores text annotation content through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(24)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await placeTextAnnotation(overlay, 'Layout note')

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Annotated' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({ type: 'text', text: 'Layout note' }),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Text annotation 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Annotated' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Edit text for Text annotation 1',
      }),
    )
    expect(
      screen.getByRole('textbox', { name: 'Text for Text annotation 1' }),
    ).toHaveValue('Layout note')
  })

  it('saves and restores icon marker types through chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(24)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await placeIconMarker(overlay, 'Arrow', [280, 185])

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Markers' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({ type: 'arrowMarker' }),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Arrow marker 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Markers' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Arrow marker 1/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('saves and restores Price range separately from temporary Measure', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(24)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await choosePriceRange()
    dragPlot(overlay, [140, 130], [420, 345])
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Range layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'priceRange',
        anchors: expect.any(Array),
      }),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Price range 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Range layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Price range 1/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('saves and restores Long and Short Position drawing types', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await choosePositionTool('Long position')
    dragPlot(overlay, [150, 150], [390, 340])
    await choosePositionTool('Short position')
    dragPlot(overlay, [190, 340], [520, 150])

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Positions' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'longPosition',
        anchors: expect.any(Array),
      }),
      expect.objectContaining({
        type: 'shortPosition',
        anchors: expect.any(Array),
      }),
    ])

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove all drawing tools' }),
    )
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Positions' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Long position 1/i }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('treeitem', { name: /Short position 2/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('saves and restores Ellipse type and two anchors in chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await chooseEllipseTool()
    dragPlot(overlay, [180, 140], [460, 370])

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Ellipse layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({ type: 'ellipse', anchors: expect.any(Array) }),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Ellipse 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Ellipse layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Ellipse 1/i }),
    ).toBeInTheDocument()
  })

  it('saves and restores a one-anchor Horizontal Ray in chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await chooseLineTool('Horizontal Ray')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 240, clientY: 190 })
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Horizontal Ray layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'horizontalRay',
        anchors: [
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
        ],
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Horizontal Ray 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Horizontal Ray layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Horizontal Ray 1/i }),
    ).toBeInTheDocument()
  })

  it('saves and restores a Vertical line with its single time anchor', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await chooseLineTool('Vertical line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 320, clientY: 180 })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Vertical line' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'verticalLine',
        anchors: [expect.objectContaining({ time: expect.any(Number) })],
      }),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Vertical line 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Vertical line' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Vertical line 1/i }),
    ).toBeInTheDocument()
  })

  it('saves and restores a Cross line with its single time/price anchor', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await chooseLineTool('Cross line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 320, clientY: 180 })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Cross line' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'crossLine',
        anchors: [
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
        ],
      }),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Cross line 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Cross line' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Cross line 1/i }),
    ).toBeInTheDocument()
  })

  it('saves and restores Extended line anchors in chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await chooseLineTool('Extended line')
    fireEvent.pointerDown(overlay, { button: 0, clientX: 200, clientY: 160 })
    fireEvent.pointerMove(overlay, { clientX: 430, clientY: 250 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 430, clientY: 250 })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Extended line layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'extendedLine',
        anchors: expect.any(Array),
      }),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Extended line 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Extended line layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Extended line 1/i }),
    ).toBeInTheDocument()
  })

  it('saves and restores three Parallel Channel anchors in chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await chooseParallelChannelTool()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 160, clientY: 180 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 430, clientY: 280 })
    fireEvent.pointerMove(overlay, { clientX: 350, clientY: 380 })
    fireEvent.pointerDown(overlay, { button: 0, clientX: 350, clientY: 380 })

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Channel layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'parallelChannel',
        anchors: [
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
        ],
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Parallel channel 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Channel layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Parallel channel 1/i }),
    ).toBeInTheDocument()
  })

  it('saves and restores a Date and Price Range with two anchors', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await chooseDatePriceRangeTool()
    dragPlot(overlay, [180, 145], [470, 360])

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Absolute range' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'datePriceRange',
        anchors: expect.arrayContaining([
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
        ]),
      }),
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Remove Date and Price Range 1',
      }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Absolute range' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Date and Price Range 1/i }),
    ).toBeInTheDocument()
  })

  it('saves and restores the one-anchor Anchored VWAP in chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await chooseAnchoredVwapTool()
    fireEvent.pointerDown(overlay, { button: 0, clientX: 250, clientY: 210 })
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Anchored VWAP layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'anchoredVwap',
        anchors: [
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
        ],
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove Anchored VWAP 1' }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Anchored VWAP layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Anchored VWAP 1/i }),
    ).toBeInTheDocument()
  })

  it('saves and restores three Fibonacci Extension anchors in chart layouts', async () => {
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    const { overlay } = await mountChart(
      <TradingChart data={series(30)} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    await chooseFibonacciExtensionTool()
    const anchors = [
      [160, 170],
      [380, 290],
      [280, 220],
    ] as const
    for (const [index, [clientX, clientY]] of anchors.entries()) {
      if (index > 0) fireEvent.pointerMove(overlay, { clientX, clientY })
      fireEvent.pointerDown(overlay, { button: 0, clientX, clientY })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Fib extension layout' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).drawings).toEqual([
      expect.objectContaining({
        type: 'fibonacciExtension',
        anchors: [
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
          expect.objectContaining({
            time: expect.any(Number),
            price: expect.any(Number),
          }),
        ],
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Remove Trend-Based Fib Extension 1',
      }),
    )
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Object tree' }), {
      key: 'Escape',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Fib extension layout',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', {
        name: /Trend-Based Fib Extension 1/i,
      }),
    ).toBeInTheDocument()
  })

  it('captures controlled interval, style and indicator props', async () => {
    const savedRecords: ChartLayoutRecord[] = []
    const storage: LayoutStorage = {
      async list() {
        return []
      },
      async get() {
        return null
      },
      async save(record) {
        savedRecords.push(record)
      },
      async delete() {},
    }
    render(
      <TradingChart
        data={series(5)}
        interval="1h"
        onIntervalChange={() => {}}
        chartStyle="baseline"
        onChartStyleChange={() => {}}
        indicators={[
          {
            instanceId: 'ema-controlled',
            definitionId: 'ema',
            inputs: { period: 12 },
          },
        ]}
        onIndicatorsChange={() => {}}
        theme="dark"
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      {
        target: { value: 'Controlled view' },
      },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(savedRecords).toHaveLength(1))
    expect(parseLayoutState(savedRecords[0]!.content)).toMatchObject({
      interval: '1h',
      chartStyle: 'baseline',
      theme: 'dark',
      indicators: [
        {
          instanceId: 'ema-controlled',
          definitionId: 'ema',
          inputs: { period: 12 },
        },
      ],
    })
  })

  it('saves and reloads comparison symbols through chart layouts', async () => {
    const { feed, resolveSymbol } = createComparisonDatafeed()
    const records: ChartLayoutRecord[] = []
    const storage = createLayoutStorage(records)
    await mountChart(
      <TradingChart
        datafeed={feed}
        defaultInterval="1m"
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save chart layout' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Compare' }))
    const compareDialog = await screen.findByRole('dialog', {
      name: 'Compare symbols',
    })
    fireEvent.change(
      within(compareDialog).getByRole('searchbox', {
        name: 'Search comparison symbols',
      }),
      { target: { value: 'comp' } },
    )
    fireEvent.click(
      await within(compareDialog).findByRole('button', {
        name: /COMP Comparison Co TEST/,
      }),
    )
    await waitFor(() => expect(screen.getByText('+20.00%')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Save chart layout' }))
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'Layout name' }),
      { target: { value: 'Benchmarks' } },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save layout' }))
    await waitFor(() => expect(records).toHaveLength(1))
    expect(parseLayoutState(records[0]!.content).comparisonSymbols).toEqual([
      'COMP',
    ])

    fireEvent.click(
      screen.getByRole('button', { name: 'Remove COMP comparison' }),
    )
    await waitFor(() => expect(screen.queryByText('Comparison Co')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Benchmarks' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await waitFor(() => expect(screen.getByText('+20.00%')).toBeInTheDocument())
    expect(
      resolveSymbol.mock.calls.filter(([symbol]) => symbol === 'COMP'),
    ).toHaveLength(2)
  })

  it('clears drawing history when a layout is restored for the same symbol', async () => {
    const storage = createLayoutStorage([
      savedLayout('layout-empty', 'Empty layout', {
        symbol: 'DEMO',
        drawings: [],
      }),
    ])
    const { overlay } = await mountChart(
      <TradingChart layoutStorage={storage} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Trend line' }))
    fireEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Horizontal line' }),
    )
    fireEvent.pointerDown(overlay, {
      button: 0,
      clientX: 260,
      clientY: 140,
    })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute(
        'aria-disabled',
      ),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Empty layout' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Chart layouts' }),
      ).toBeNull(),
    )
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
      expect(screen.getByRole('button', { name: 'Redo' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
    })
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(await screen.findByRole('tree')).toHaveTextContent(
      'No drawing objects yet.',
    )
  })

  it('preflights and restores a feed-backed layout without resolving twice', async () => {
    const timestamp = Math.floor(Date.now() / 60_000) * 60_000 - 5 * 60_000
    const record = savedLayout('layout-alt', 'Alternate', {
      symbol: 'ALT',
      drawings: [
        {
          id: 'saved-line',
          type: 'horizontalLine',
          anchors: [{ time: timestamp, price: 105 }],
          style: { color: '#2962ff', lineWidth: 1.5 },
          locked: false,
          hidden: false,
        },
      ],
      indicators: [
        { instanceId: 'saved-sma', definitionId: 'sma', inputs: { period: 2 } },
      ],
    })
    const storage = createLayoutStorage([record])
    const { feed, onReady, resolveSymbol, getBars } = createLayoutDatafeed(
      async (symbol) => layoutSymbolInfo(symbol),
    )
    const { container } = await mountChart(
      <TradingChart
        datafeed={feed}
        defaultInterval="1m"
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1m/),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Alternate' }),
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/ALT 5m Line chart/),
    )
    expect(container.firstElementChild).toHaveClass('tc-chart--dark')
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Percent scale' }),
      ).toHaveAttribute('aria-pressed', 'true'),
    )
    expect(resolveSymbol.mock.calls.map(([symbol]) => symbol)).toEqual([
      'DEMO',
      'ALT',
    ])
    expect(onReady).toHaveBeenCalledOnce()
    expect(getBars).toHaveBeenCalledWith(
      layoutSymbolInfo('ALT'),
      expect.any(Object),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Object tree' }))
    expect(
      await screen.findByRole('treeitem', { name: /Horizontal line 1/ }),
    ).toBeInTheDocument()
  })

  it('keeps the current chart on corrupt layouts and symbol-resolution failures', async () => {
    const records = [
      savedLayout('layout-unknown', 'Unknown symbol', {
        symbol: 'MISSING',
        chartStyle: 'area',
        theme: 'dark',
      }),
      {
        ...savedLayout('layout-corrupt', 'Corrupt layout'),
        content: '{invalid json',
      },
    ]
    const storage = createLayoutStorage(records)
    const { feed, onReady, resolveSymbol, getBars } = createLayoutDatafeed(
      async (symbol) => {
        if (symbol === 'MISSING') throw new Error('Unknown symbol')
        return layoutSymbolInfo(symbol)
      },
    )
    const { container } = await mountChart(
      <TradingChart datafeed={feed} layoutStorage={storage} />,
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1h/),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Unknown symbol' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Unknown symbol')
    expect(
      screen.getByRole('group', { name: 'DEMO chart' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Chart style: Candles' }),
    ).toBeInTheDocument()
    expect(container.firstElementChild).toHaveClass('tc-chart--light')

    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Corrupt layout' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Saved layout is not valid JSON',
    )
    expect(resolveSymbol).toHaveBeenCalledTimes(2)
    expect(onReady).toHaveBeenCalledOnce()
    expect(getBars).toHaveBeenCalledOnce()
    expect(
      screen.getByRole('group', { name: 'DEMO chart' }),
    ).toBeInTheDocument()
  })

  it('ignores a stale layout symbol resolution after a newer layout loads', async () => {
    let resolveSlow!: (info: SymbolInfo) => void
    const slowResolution = new Promise<SymbolInfo>((resolve) => {
      resolveSlow = resolve
    })
    const storage = createLayoutStorage([
      savedLayout('layout-slow', 'Slow layout', { symbol: 'SLOW' }),
      savedLayout('layout-fast', 'Fast layout', {
        symbol: 'FAST',
        chartStyle: 'baseline',
      }),
    ])
    const { feed } = createLayoutDatafeed(async (symbol) =>
      symbol === 'SLOW' ? slowResolution : layoutSymbolInfo(symbol),
    )
    await mountChart(<TradingChart datafeed={feed} layoutStorage={storage} />)
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/DEMO 1h/),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Slow layout' }),
    )
    await waitFor(() => expect(feed.resolveSymbol).toHaveBeenCalledWith('SLOW'))
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Chart layouts' }), {
      key: 'Escape',
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Load layout Fast layout' }),
    )
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAccessibleName(/FAST 5m Baseline/),
    )
    await act(async () => {
      resolveSlow(layoutSymbolInfo('SLOW'))
      await slowResolution
    })
    expect(
      screen.getByRole('group', { name: 'FAST chart' }),
    ).toBeInTheDocument()
  })

  it('requests controlled layout values without replacing controlled props', async () => {
    const onIntervalChange = vi.fn()
    const onChartStyleChange = vi.fn()
    const onIndicatorsChange = vi.fn()
    const layout = savedLayout('layout-controlled', 'Controlled request', {
      symbol: 'DEMO',
      interval: '5m',
      chartStyle: 'area',
      indicators: [
        {
          instanceId: 'layout-ema',
          definitionId: 'ema',
          inputs: { period: 5 },
        },
      ],
    })
    const storage = createLayoutStorage([layout])
    render(
      <TradingChart
        data={series(8)}
        interval="1h"
        onIntervalChange={onIntervalChange}
        chartStyle="candles"
        onChartStyleChange={onChartStyleChange}
        indicators={[
          {
            instanceId: 'current-sma',
            definitionId: 'sma',
            inputs: { period: 3 },
          },
        ]}
        onIndicatorsChange={onIndicatorsChange}
        layoutStorage={storage}
      />,
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Chart layouts' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chart layouts' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Load layout Controlled request',
      }),
    )
    await waitFor(() => expect(onIntervalChange).toHaveBeenCalledWith('5m'))
    expect(onChartStyleChange).toHaveBeenCalledWith('area')
    expect(onIndicatorsChange).toHaveBeenCalledWith([
      { instanceId: 'layout-ema', definitionId: 'ema', inputs: { period: 5 } },
    ])
    expect(screen.getByRole('button', { name: '1 hour' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Chart style: Candles' }),
    ).toBeInTheDocument()
  })
})

describe('TradingChart server rendering', () => {
  it('renders the whole shell as static markup without a stylesheet', () => {
    const markup = renderToStaticMarkup(<TradingChart data={data} />)
    expect(markup).toContain('class="tc-chart tc-chart--light"')
    expect(markup).toContain('role="group" aria-label="DEMO chart"')
    expect(markup).toContain(
      'aria-label="DEMO 1h candlestick chart with 3 bars"',
    )
    expect(markup).toContain('--tc-background:#ffffff')
    expect(markup).toContain('tc-chart__bottom')
    expect(markup).toContain('<canvas')
    expect(markup).not.toContain('<style')
    // Server rendering never injects the stylesheet.
    const sheets = () =>
      document.querySelectorAll(`style#${STYLE_ELEMENT_ID}`).length
    const before = sheets()
    renderToStaticMarkup(<TradingChart />)
    expect(sheets()).toBe(before)
  })
})
