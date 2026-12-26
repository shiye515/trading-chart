import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createSyntheticDatafeed,
  createLocalStorageChartGridWorkspaceStorage,
  TradingChart,
  TradingChartGrid,
  type ChartStyle,
  type Datafeed,
  type Interval,
  type MarkRequest,
} from '../src/index.js'
import { bucketStart } from '../src/components/TradingChart/aggregation.js'
import { addIntervals } from '../src/components/TradingChart/intervals.js'

const demoDatafeed = createSyntheticDatafeed()
const gridStorage = createLocalStorageChartGridWorkspaceStorage(
  window.localStorage,
)

const featureInfo = {
  'getting-started': {
    title: 'Getting started',
    description: 'Render a chart with the built-in offline synthetic data.',
  },
  'chart-api': {
    title: 'Chart API',
    description: 'Control symbol, interval, theme and visible time range.',
  },
  'chart-configuration': {
    title: 'Chart configuration',
    description:
      'Change series styles and inspect session-aware chart controls.',
  },
  datafeeds: {
    title: 'Datafeeds and symbols',
    description: 'Use a Datafeed for history, symbol resolution and streaming.',
  },
  indicators: {
    title: 'Indicators',
    description:
      'Start with active studies and add more from the Indicators menu.',
  },
  'drawing-tools': {
    title: 'Drawing tools',
    description:
      'Create annotations with the drawing toolbar and edit them on chart.',
  },
  'measurement-tools': {
    title: 'Measurement tools',
    description:
      'Use the ruler and range tools to inspect price and time movement.',
  },
  interactions: {
    title: 'Chart interactions',
    description: 'Explore chart navigation, scales, replay and context menus.',
  },
  'layouts-and-export': {
    title: 'Layouts and export',
    description: 'Save chart state, export snapshots and download loaded data.',
  },
  'multi-chart': {
    title: 'Multi-chart grids',
    description: 'Compare symbols across panels and synchronize chart actions.',
  },
} as const

type Feature = keyof typeof featureInfo

function resolveFeature(): Feature {
  const value = new URLSearchParams(window.location.search).get('feature')
  return value && value in featureInfo ? (value as Feature) : 'getting-started'
}

function FeatureDemo({ feature }: { feature: Feature }) {
  const info = featureInfo[feature]
  const [style, setStyle] = useState<ChartStyle>('candles')
  const [interval, setInterval] = useState<Interval>('5m')
  const [symbol, setSymbol] = useState('DEMO')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const sessionFeed: Datafeed = {
    ...demoDatafeed,
    async resolveSymbol(ticker) {
      const resolved = await demoDatafeed.resolveSymbol(ticker)
      return {
        ...resolved,
        timezone: 'America/New_York',
        session: '0930-1600:23456',
        extendedSession: '0400-2000:23456',
      }
    },
  }

  const featureFeed: Datafeed = {
    ...sessionFeed,
    async onReady() {
      return {
        ...(await sessionFeed.onReady()),
        supportsMarks: true,
        supportsTimescaleMarks: true,
      }
    },
    async getMarks(_info, request: MarkRequest) {
      let time = bucketStart(
        Math.floor(request.from + (request.to - request.from) * 0.48),
        request.interval,
      )
      if (time < request.from) time = addIntervals(time, request.interval, 1)
      return time < request.to
        ? [
            {
              id: `earnings-${time}`,
              time,
              label: 'E',
              color: '#f0a000',
              text: ['Quarterly earnings', 'Example event mark'],
            },
          ]
        : []
    },
    async getTimescaleMarks(_info, request: MarkRequest) {
      const time = Math.floor(request.from + (request.to - request.from) * 0.7)
      return time < request.to
        ? [
            {
              id: `dividend-${time}`,
              time,
              label: 'D',
              color: '#089981',
              shape: 'circle',
              tooltip: ['Cash dividend', 'Example time-scale mark'],
            },
          ]
        : []
    },
  }

  const common = { theme, defaultInterval: interval } as const
  let chart
  let grid = false

  switch (feature) {
    case 'chart-api':
      chart = (
        <TradingChart
          {...common}
          topToolbar={{
            symbolSearch: true,
            compare: false,
            interval: true,
            chartStyle: true,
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
            rangeTabs: true,
            goToDate: false,
            goToLatest: false,
            barReplay: false,
            timezone: false,
            session: false,
            percentScale: false,
            logScale: false,
            autoScale: true,
          }}
          themeOverrides={{
            upColor: '#22ab94',
            downColor: '#f7525f',
            gridColor: '#627087',
            lineColor: '#8b6cff',
          }}
          symbol={symbol}
          onSymbolChange={setSymbol}
          interval={interval}
          onIntervalChange={setInterval}
          onCrosshairMove={(event) => {
            if (event)
              document.title = `${event.bar.close.toFixed(2)} · ${info.title}`
          }}
        />
      )
      break
    case 'chart-configuration':
      chart = (
        <TradingChart
          {...common}
          datafeed={featureFeed}
          chartStyle={style}
          onChartStyleChange={setStyle}
        />
      )
      break
    case 'datafeeds':
      chart = (
        <TradingChart
          {...common}
          datafeed={demoDatafeed}
          symbol={symbol}
          onSymbolChange={setSymbol}
        />
      )
      break
    case 'indicators':
      chart = (
        <TradingChart
          {...common}
          datafeed={demoDatafeed}
          defaultIndicators={[
            {
              instanceId: 'demo-rsi',
              definitionId: 'rsi',
              inputs: { period: 14 },
            },
            {
              instanceId: 'demo-ema',
              definitionId: 'ema',
              inputs: { period: 20 },
            },
          ]}
        />
      )
      break
    case 'drawing-tools':
      chart = <TradingChart {...common} datafeed={demoDatafeed} />
      break
    case 'measurement-tools':
      chart = <TradingChart {...common} datafeed={demoDatafeed} />
      break
    case 'interactions':
      chart = (
        <TradingChart
          {...common}
          datafeed={demoDatafeed}
          onPriceAlert={(event) =>
            window.alert(`${event.symbol} ${event.direction}: ${event.price}`)
          }
        />
      )
      break
    case 'layouts-and-export':
      chart = (
        <TradingChart
          {...common}
          datafeed={demoDatafeed}
          layoutStorage={undefined}
        />
      )
      break
    case 'multi-chart':
      grid = true
      chart = (
        <TradingChartGrid
          defaultLayout="four"
          gridLayoutStorage={gridStorage}
          syncCrosshair
          syncInterval
          syncPriceScale
          syncSymbol
          syncTimeScale
        >
          {['DEMO', 'ACME', 'ALT', 'DEMO'].map((ticker, index) => (
            <TradingChart
              key={`${ticker}-${index}`}
              datafeed={demoDatafeed}
              symbol={ticker}
              defaultInterval={index % 2 === 0 ? '5m' : '1h'}
              theme={theme}
            />
          ))}
        </TradingChartGrid>
      )
      break
    case 'getting-started':
    default:
      chart = <TradingChart {...common} />
  }

  return (
    <main className="demo-shell">
      <header className="demo-header">
        <a className="demo-header__back" href="./">
          ← All demos
        </a>
        <h1>{info.title}</h1>
        <p className="demo-header__description">{info.description}</p>
        <button
          className="demo-header__pc"
          type="button"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        >
          {theme === 'light' ? 'Dark theme' : 'Light theme'}
        </button>
        <a className="demo-header__pc" href="./pc/">
          PC playground
        </a>
      </header>
      <section
        className={`demo-chart${grid ? ' demo-chart--grid' : ''}`}
        aria-label={`${info.title} interactive demo`}
      >
        {chart}
      </section>
      <p className="demo-callout">
        {feature === 'chart-configuration' && (
          <>
            Use the chart-style button to switch between candles, line, area,
            Heikin Ashi and other renderers. Symbol metadata also exposes
            regular and extended sessions in the exchange timezone.
          </>
        )}
        {feature === 'datafeeds' && (
          <>
            Try Symbol search, change intervals, then watch the latest bar
            update from the synthetic stream.
          </>
        )}
        {feature === 'indicators' && (
          <>
            Two studies are enabled on load. Open Indicators to add, configure
            or remove built-in studies.
          </>
        )}
        {feature === 'drawing-tools' && (
          <>
            Choose a tool from the left toolbar, place its anchors, then select
            the drawing to edit or remove it.
          </>
        )}
        {feature === 'measurement-tools' && (
          <>
            Choose Measure from the left toolbar and drag between two points to
            inspect price, percent and elapsed time.
          </>
        )}
        {feature === 'interactions' && (
          <>
            Try chart navigation, price-scale controls, replay and the context
            menu. Create an alert to see callback feedback.
          </>
        )}
        {feature === 'layouts-and-export' && (
          <>
            Use the top toolbar to save and restore layouts. The chart context
            menu includes data export and snapshot actions.
          </>
        )}
        {feature === 'multi-chart' && (
          <>
            Change the grid preset, drag separators, focus a panel, and compare
            synchronized crosshair, interval and time navigation.
          </>
        )}
        {feature === 'chart-api' && (
          <>
            This chart exposes only Symbol search, interval/style selectors,
            Settings, range tabs and Auto scale. The other controls are disabled
            through the per-feature toolbar options; move the crosshair to
            report the raw bar.
          </>
        )}
        {feature === 'getting-started' && (
          <>
            No props or datafeed are required. The chart fills this region and
            uses deterministic synthetic OHLCV bars.
          </>
        )}
      </p>
    </main>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('missing #root element')
createRoot(root).render(
  <StrictMode>
    <FeatureDemo feature={resolveFeature()} />
  </StrictMode>,
)
