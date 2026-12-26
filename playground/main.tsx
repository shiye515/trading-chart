import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createSyntheticDatafeed,
  createLocalStorageChartGridWorkspaceStorage,
  TradingChart,
  TradingChartGrid,
  type Bar,
  type ChartLayoutRecord,
  type Datafeed,
  type IndicatorTemplateRecord,
  type IndicatorTemplateStorage,
  type LayoutStorage,
  type MarkRequest,
  type ChartMark,
  type TimescaleMark,
  type TimeRange,
} from '../src/index.js'
import { bucketStart } from '../src/components/TradingChart/aggregation.js'
import { addIntervals } from '../src/components/TradingChart/intervals.js'

const demoDatafeed = createSyntheticDatafeed()
const playgroundGridLayoutStorage = createLocalStorageChartGridWorkspaceStorage(
  window.localStorage,
)
const sessionDatafeed: Datafeed = {
  ...demoDatafeed,
  async resolveSymbol(symbol) {
    const info = await demoDatafeed.resolveSymbol(symbol)
    return {
      ...info,
      timezone: 'America/New_York',
      session: '0930-1600:23456',
      extendedSession: '0400-2000:23456',
    }
  },
}
const customLayouts = new Map<string, ChartLayoutRecord>()
const customLayoutStorage: LayoutStorage = {
  async list() {
    return [...customLayouts.values()].map(({ id, name, updatedAt }) => ({
      id,
      name,
      updatedAt,
    }))
  },
  async get(id) {
    return customLayouts.get(id) ?? null
  },
  async save(record) {
    customLayouts.set(record.id, record)
  },
  async delete(id) {
    customLayouts.delete(id)
  },
}
const indicatorTemplates = new Map<string, IndicatorTemplateRecord>()
const playgroundIndicatorTemplateStorage: IndicatorTemplateStorage = {
  async list() {
    return [...indicatorTemplates.values()].map(
      ({ id, name, updatedAt, indicators }) => ({
        id,
        name,
        updatedAt,
        indicatorCount: indicators.length,
      }),
    )
  },
  async get(id) {
    return indicatorTemplates.get(id) ?? null
  },
  async save(template) {
    indicatorTemplates.set(template.id, template)
  },
  async delete(id) {
    indicatorTemplates.delete(id)
  },
}
const eventDatafeed: Datafeed = {
  ...demoDatafeed,
  async resolveSymbol(symbol) {
    if (symbol !== 'DEMO' && symbol !== 'ALT')
      throw new Error(`Unknown event symbol: ${symbol}`)
    const info = await demoDatafeed.resolveSymbol('DEMO')
    return {
      ...info,
      symbol,
      description: symbol === 'DEMO' ? 'Demo events' : 'Alternate events',
    }
  },
  async onReady() {
    return {
      ...(await demoDatafeed.onReady()),
      supportsMarks: true,
      supportsTimescaleMarks: true,
    }
  },
  async getMarks(info, request: MarkRequest) {
    return eventTimes(info.symbol, request).map(
      ({ time, index }) =>
        ({
          id: `${info.symbol}-event-${time}-${index}`,
          time,
          label: index === 0 ? 'D' : 'E',
          color: index === 0 ? '#089981' : '#f0a000',
          text:
            index === 0
              ? ['Cash dividend', 'Example: $0.42 per share']
              : [
                  'Quarterly earnings',
                  'Example: earnings released after close',
                ],
        }) satisfies ChartMark,
    )
  },
  async getTimescaleMarks(info, request) {
    const time = Math.floor(request.from + (request.to - request.from) * 0.5)
    if (time >= request.to) return []
    const event = eventTimes(info.symbol, request)[1]
    if (!event) return []
    return [
      {
        id: `${info.symbol}-time-${event.time}`,
        time,
        label: 'E',
        color: '#f0a000',
        shape: 'triangle',
        tooltip: ['Quarterly earnings', 'Example timeline marker'],
      } satisfies TimescaleMark,
    ]
  },
}

function eventTimes(symbol: string, request: MarkRequest) {
  return [0.32, 0.68].flatMap((fraction, index) => {
    let time = bucketStart(
      Math.floor(request.from + (request.to - request.from) * fraction),
      request.interval,
    )
    if (time < request.from) time = addIntervals(time, request.interval, 1)
    return time >= request.from && time < request.to
      ? [{ time, index: symbol === 'DEMO' ? index : 1 - index }]
      : []
  })
}
const staticBars: Bar[] = Array.from({ length: 80 }, (_, index) => {
  const close = 100 + Math.sin(index / 3) * 7 + index * 0.12
  return {
    time: Date.UTC(2026, 11, 15, 9) + index * 3_600_000,
    open: close - 0.4,
    high: close + 1,
    low: close - 1,
    close,
    volume: 1_000 + index * 5,
  }
})

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('missing #root element')

function Playground() {
  const [dark, setDark] = useState(false)
  const [eventSymbol, setEventSymbol] = useState<'DEMO' | 'ALT'>('DEMO')
  const [controlledPrimarySymbol, setControlledPrimarySymbol] = useState('DEMO')
  const [controlledPrimaryVisibleRange, setControlledPrimaryVisibleRange] =
    useState<TimeRange | undefined>(undefined)
  const [mode, setMode] = useState<'24x7' | 'session' | 'events' | 'static'>(
    '24x7',
  )
  const [layoutStorageMode, setLayoutStorageMode] = useState<
    'browser' | 'custom'
  >('browser')
  const layoutStorage =
    layoutStorageMode === 'custom' ? customLayoutStorage : undefined
  const scrollTest = new URLSearchParams(window.location.search).has(
    'scroll-test',
  )
  const chart = (
    <TradingChartGrid
      defaultLayout="single"
      gridLayoutStorage={playgroundGridLayoutStorage}
      syncCrosshair
      syncInterval
      syncPriceScale
      syncSymbol
      syncTimeScale
    >
      {Array.from({ length: 4 }, (_, index) => {
        const key = `${mode}-${index}`
        const defaultInterval = mode === 'static' || index === 3 ? '1h' : '5m'
        const chartProps = {
          defaultInterval,
          theme: dark ? 'dark' : 'light',
          layoutStorage,
          indicatorTemplateStorage: playgroundIndicatorTemplateStorage,
        } as const
        if (mode === 'static')
          return (
            <TradingChart
              key={key}
              {...chartProps}
              data={staticBars}
              visibleTimeRange={
                index === 0 ? controlledPrimaryVisibleRange : undefined
              }
              onVisibleTimeRangeChange={
                index === 0 ? setControlledPrimaryVisibleRange : undefined
              }
            />
          )
        const datafeed =
          mode === 'session'
            ? sessionDatafeed
            : mode === 'events'
              ? eventDatafeed
              : demoDatafeed
        const defaultSymbol =
          mode === 'events'
            ? index === 0
              ? eventSymbol
              : index % 2 === 0
                ? 'DEMO'
                : 'ALT'
            : (['DEMO', 'ACME', 'ALT', 'DEMO'][index] ?? 'DEMO')
        const symbol =
          mode === '24x7' && index === 0
            ? controlledPrimarySymbol
            : defaultSymbol
        return (
          <TradingChart
            key={key}
            {...chartProps}
            datafeed={datafeed}
            symbol={symbol}
            onSymbolChange={
              mode === '24x7' && index === 0
                ? setControlledPrimarySymbol
                : undefined
            }
            visibleTimeRange={
              mode === '24x7' && index === 0
                ? controlledPrimaryVisibleRange
                : undefined
            }
            onVisibleTimeRangeChange={
              mode === '24x7' && index === 0
                ? setControlledPrimaryVisibleRange
                : undefined
            }
          />
        )
      })}
    </TradingChartGrid>
  )
  return (
    <>
      <div className="playground-controls">
        <a href="../" aria-label="Back to demo navigation">
          Demos
        </a>
        <label className="demo-data-mode">
          Demo data
          <select
            aria-label="Demo data mode"
            value={mode}
            onChange={(event) => {
              setMode(event.currentTarget.value as typeof mode)
              setControlledPrimaryVisibleRange(undefined)
            }}
          >
            <option value="24x7">24x7 feed</option>
            <option value="session">Exchange session</option>
            <option value="events">Event marks feed</option>
            <option value="static">Static bars</option>
          </select>
        </label>
        <label className="demo-data-mode">
          Layout storage
          <select
            aria-label="Layout storage mode"
            value={layoutStorageMode}
            onChange={(event) =>
              setLayoutStorageMode(
                event.currentTarget.value as typeof layoutStorageMode,
              )
            }
          >
            <option value="browser">Browser localStorage</option>
            <option value="custom">
              Custom memory adapter (clears on refresh)
            </option>
          </select>
        </label>
        {mode === 'events' && (
          <label className="demo-data-mode">
            Event symbol
            <select
              aria-label="Event symbol"
              value={eventSymbol}
              onChange={(event) =>
                setEventSymbol(event.currentTarget.value as typeof eventSymbol)
              }
            >
              <option value="DEMO">DEMO</option>
              <option value="ALT">ALT</option>
            </select>
          </label>
        )}
        <button
          className="theme-switch"
          type="button"
          aria-label="Dark theme"
          aria-pressed={dark}
          title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={() => setDark(!dark)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" />
            <path d="M10 2.5a7.5 7.5 0 0 0 0 15Z" fill="currentColor" />
          </svg>
        </button>
      </div>
      <div
        className={scrollTest ? 'playground-scroll-test' : 'playground-chart'}
      >
        <div className="playground-chart__instance">{chart}</div>
        {scrollTest && (
          <section className="playground-scroll-test__tail">
            <strong>Page scroll test</strong>
            <p>
              This content is outside the chart. Scroll here to verify that page
              navigation remains available while chart gestures stay local to
              the plot.
            </p>
          </section>
        )}
      </div>
    </>
  )
}

createRoot(rootElement).render(
  <StrictMode>
    <Playground />
  </StrictMode>,
)
