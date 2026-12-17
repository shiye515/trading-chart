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
import { StrictMode, type ReactElement } from 'react'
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
import { TradingChart } from './TradingChart.js'
import { layoutTextAnnotation } from './drawings/textAnnotation.js'
import { darkTheme } from './theme.js'
import { createSyntheticDatafeed } from './syntheticDatafeed.js'
import {
  parseLayoutState,
  serializeLayoutState,
  type LayoutStateInput,
} from './layoutState.js'
import type { ChartLayoutRecord, LayoutStorage } from './layouts.js'
import type {
  IndicatorTemplateRecord,
  IndicatorTemplateStorage,
} from './indicatorTemplates.js'
import type {
  ChartMark,
  Datafeed,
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

let contexts: Map<HTMLCanvasElement, Fake2DContext>
beforeAll(() => {
  contexts = stubCanvasContexts()
})
afterEach(() => {
  cleanup()
  removeFullscreen()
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

  it('shows the last 650 bars of a long series', async () => {
    const { main } = await mountChart(<TradingChart data={series(1000)} />)
    const visible = candleCount(contexts.get(main))
    expect(visible).toBe(650)
  })

  it('returns to the default view when the data changes', async () => {
    const { main, overlay, rerender } = await mountChart(
      <TradingChart data={data} />,
    )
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

    rerender(<TradingChart data={[...data]} />)
    await waitFor(() => expect(candleWicks(contexts.get(main))).toEqual(start))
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
    const { main, overlay } = await mountChart(<TradingChart data={data} />)
    const start = candleWicks(contexts.get(main))
    overlay.dispatchEvent(
      new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 120 }),
    )
    await nextFrame(main)
    expect(candleWicks(contexts.get(main))).not.toEqual(start)

    fireEvent.doubleClick(overlay)
    await waitFor(() => expect(candleWicks(contexts.get(main))).toEqual(start))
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

  it('opens the indicator picker with the five implemented studies', async () => {
    await mountChart(<TradingChart />)
    fireEvent.click(screen.getByRole('button', { name: 'Indicators' }))
    const dialog = screen.getByRole('dialog', { name: 'Indicators' })
    expect(
      within(dialog).getByRole('button', { name: 'Moving Average, Overlay' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Exponential Moving Average, Overlay',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', {
        name: 'Relative Strength Index, Separate pane',
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'MACD, Separate pane' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Bollinger Bands, Overlay' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('searchbox', { name: 'Search indicators' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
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

  it('enables the first drawing tools and keeps later tools unavailable', () => {
    render(<TradingChart />)
    const group = screen.getByRole('group', { name: 'Drawing tools' })
    const buttons = within(group).getAllByRole('button')
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Cursor',
      'Trend line',
      'Fibonacci retracement',
      'Patterns',
      'Prediction and measurement tools',
      'Geometric shapes',
      'Annotation tools',
      'Icons',
      'Measure',
      'Zoom in',
      'Magnet mode',
      'Stay in drawing mode',
      'Lock all drawing tools',
      'Hide all drawing tools',
      'Remove all drawing tools',
      'Object tree',
    ])
    for (const index of [3, 4, 14]) {
      expect(buttons[index]).toHaveAttribute('aria-disabled', 'true')
      expect(buttons[index]).toHaveAttribute('tabindex', '-1')
    }
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'true')
    expect(buttons[1]).not.toHaveAttribute('aria-disabled')
    expect(buttons[2]).not.toHaveAttribute('aria-disabled')
    expect(buttons[5]).not.toHaveAttribute('aria-disabled')
    expect(buttons[6]).not.toHaveAttribute('aria-disabled')
    expect(buttons[7]).not.toHaveAttribute('aria-disabled')
    expect(buttons[8]).not.toHaveAttribute('aria-disabled')
    expect(buttons[9]).not.toHaveAttribute('aria-disabled')
    expect(buttons[15]).not.toHaveAttribute('aria-disabled')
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

  it('gives every button its own accessible name and a tooltip', () => {
    const { container } = render(<TradingChart symbol="acme" />)
    const buttons = Array.from(container.querySelectorAll('button'))
    expect(buttons).toHaveLength(46)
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
      <TradingChart datafeed={datafeed} defaultInterval="1m" />,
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
  })

  it('adds multiple Compare series on a percentage scale and removes only one', async () => {
    const { feed, resolveSymbol, subscribeBars, unsubscribeBars } =
      createComparisonDatafeed()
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

    await addComparison('comp', /COMP Comparison Co TEST/)
    expect(
      screen.getAllByRole('button', { name: /Remove COMP comparison/ }),
    ).toHaveLength(1)
    expect(
      resolveSymbol.mock.calls.filter(([symbol]) => symbol === 'COMP'),
    ).toHaveLength(1)

    const compareId = subscribeBars.mock.calls.find(
      ([info]) => info.symbol === 'COMP',
    )?.[2]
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
    ])
    expect(new Set(applied.map(({ instanceId }) => instanceId)).size).toBe(2)
    expect(applied.map(({ inputs }) => inputs.period)).toEqual([5, 20])
    expect(
      screen.queryByRole('group', { name: 'Active indicators' }),
    ).toBeNull()

    view.rerender(<TradingChart {...props} indicators={applied} />)
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: 'Settings for Moving Average' }),
      ).toHaveLength(2),
    )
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
      minuteBar('2026-01-05T14:29:00Z', 5),
      minuteBar('2026-01-05T14:30:00Z', 10),
      minuteBar('2026-01-05T14:31:00Z', 12),
      minuteBar('2026-01-05T20:59:00Z', 20),
      minuteBar('2026-01-05T21:00:00Z', 25),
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
      expect(screen.getByRole('img')).toHaveAccessibleName(/5 bars/),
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
    expect(screen.getByRole('img')).toHaveAccessibleName(/5 bars/)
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
