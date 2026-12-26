# Datafeeds and symbols

[Open the datafeeds live demo](https://shiye515.github.io/trading-chart/feature.html?feature=datafeeds).

## Minute datafeeds

Keep the datafeed instance stable across renders. The optional synthetic
feed runs offline, serves a rolling 30-day history and updates each second. It
provides deterministic DEMO, ACME and ALT symbols for testing comparisons.

```tsx
import { TradingChart, createSyntheticDatafeed } from 'trading-chart-pro'

const feed = createSyntheticDatafeed()

export function LiveChart() {
  return (
    <div style={{ height: 760 }}>
      <TradingChart datafeed={feed} symbol="DEMO" defaultInterval="5m" />
    </div>
  )
}
```

An explicit `data` array, even `[]`, takes priority over `datafeed`. Omit both
to use the static series. A custom `Datafeed` supplies the following methods.

| Method                                                | Contract                                                                                                                             |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `onReady()`                                           | Resolve with `baseInterval` set to `1m`.                                                                                             |
| `searchSymbols(query)`                                | Resolve with matching symbols, descriptions, exchanges and types.                                                                    |
| `resolveSymbol(symbol)`                               | Resolve a `SymbolInfo` with timezone, regular `session`, optional `extendedSession`, priceScale and minMove. Reject unknown symbols. |
| `getBars(info, request)`                              | Resolve with `bars` and `noData` indicating no earlier history.                                                                      |
| `subscribeBars(info, onBar, subscriberId, onStatus?)` | Deliver full one-minute snapshots; optional `onStatus` reports `connected` or `disconnected`.                                        |
| `unsubscribeBars(subscriberId)`                       | Release just that subscription.                                                                                                      |

History uses UTC milliseconds, including `from` and excluding `to`. Supply
all available minutes in that range, adding earlier minutes when needed to
reach `countBack`. Use ascending unique minute timestamps and finite OHLCV.
Pages request up to 10,080 minutes. The chart aggregates all 16 intervals
using UTC calendar boundaries and Monday-start weeks. Missing buckets stay
empty. Time and session metadata control display and filtering as described
below. Large timeframes may need many pages, and a short history can yield only
a few candles.

If the Datafeed cannot become ready, resolve the current symbol or provide the
required one-minute base interval, the chart shows **Could not connect to chart
data** with **Retry datafeed connection**. History and subscription begin only
after connection setup succeeds; the chart does not substitute synthetic data.

If a history page fails or is invalid, the chart keeps any valid bars already
loaded and shows **Could not load chart history** with a **Retry history load**
action. Retry is manual; the chart does not substitute synthetic data for the
failed request.

A valid empty page with `noData: true` means no history is available, not a
request failure. The chart shows **No chart history is available** without a
Retry action; a later valid live bar clears the message.

Status-aware feeds can report later live-stream disconnects through `onStatus`.
The chart shows **Live updates disconnected** with **Retry live updates**;
retry replaces the stream without reloading history. Existing feeds that omit
`onStatus` remain compatible and are assumed connected when subscription
returns normally.

The chart resolves `symbol` on the client. Explicit `symbolDescription` and
`exchange` override the corresponding metadata. Changing symbol, feed or
interval replaces the subscription. A new bar follows the live edge while
a historical view stays anchored to its dates.

## Compare symbols

With a connected `datafeed` and no static `data` array, use **Compare** to search
for and add one or more symbols. Each comparison is drawn as a colored line on
the primary time axis, rebased to its first available close in the visible
range. Adding the first comparison switches the price axis to percentages. The
comparison legend follows the crosshair and has a remove button for each symbol.
Comparison symbols stay selected when the primary symbol changes, and saved
chart layouts store their symbol keys so bars are loaded again from the current
datafeed. If a comparison stream reports a disconnect or its subscription throws,
that row keeps its last value and offers **Retry live updates**. Retrying replaces
only that comparison subscription without requesting history again. Compare is
disabled when symbol search is unavailable. Symbol resolution and history errors
show separate Retry actions; retrying history keeps loaded bars and does not
re-resolve the symbol or replace its stream.

## API reference

All types below are exported from the package root
(`trading-chart-pro`) as type-only exports.

### Core data types

#### `Bar`

One one-minute OHLCV bar. History pages and live updates both use it.

```ts
export interface Bar {
  time: number // UTC milliseconds, aligned to a minute boundary
  open: number
  high: number
  low: number
  close: number
  volume: number
}
```

#### `DatafeedConfiguration`

Returned by `onReady()` and declares what the source provides.

```ts
export interface DatafeedConfiguration {
  /** Source granularity. The chart builds every display interval from minutes. */
  baseInterval: '1m'
  /** Opt in to event markers attached to interval bars. */
  supportsMarks?: boolean
  /** Opt in to event markers displayed above the time axis. */
  supportsTimescaleMarks?: boolean
}
```

Any other `baseInterval` value makes connection setup fail and shows
**Could not connect to chart data**.

#### `SymbolSearchResult`

A symbol offered by a datafeed, returned by `searchSymbols()`.

```ts
export interface SymbolSearchResult {
  /** Unique key accepted by resolveSymbol. */
  symbol: string
  description: string
  exchange: string
  type: string
}
```

#### `SymbolInfo`

Resolved metadata. The minimum price increment is `minMove / priceScale`.

```ts
export interface SymbolInfo extends SymbolSearchResult {
  timezone: string
  session: string
  /** Optional extended-hours weekly session schedule, using the same syntax. */
  extendedSession?: string
  /** Positive integer price denominator. */
  priceScale: number
  /** Positive integer number of units per tick. */
  minMove: number
}
```

`session` and `extendedSession` use the same schedule syntax; the chart parses
them once per symbol and filters minutes per the selected session mode.

#### `HistoryRequest`

A half-open window of bar open times, in UTC milliseconds. `from` is
inclusive, `to` exclusive.

```ts
export interface HistoryRequest {
  /** Inclusive start. */
  from: number
  /** Exclusive end. */
  to: number
  /** Positive minimum count. Include earlier bars if the window is too short. */
  countBack: number
}
```

#### `HistoryResult`

One page of minute history. An empty `bars` array is valid only together with
`noData: true`.

```ts
export interface HistoryResult {
  /** Available minutes plus backfill in ascending order; empty when none are available. */
  bars: readonly Bar[]
  /** True when no earlier history exists; may be true with an empty bars array. */
  noData: boolean
}
```

#### `DatafeedStreamStatus`

Live stream state reported by the optional `onStatus` callback of
`subscribeBars()`.

```ts
export type DatafeedStreamStatus = 'connected' | 'disconnected'
```

#### `MarkRequest`

Visible UTC time range queried for event markers via the optional
`getMarks()` and `getTimescaleMarks()` methods.

```ts
export interface MarkRequest {
  /** Inclusive start in UTC milliseconds. */
  from: number
  /** Exclusive end in UTC milliseconds. */
  to: number
  /** Current chart interval used to align bar markers. */
  interval: Interval
}
```

`Interval` is the chart's display-interval string union (`'1m'`, `'5m'`,
`'1h'`, `'1D'`, `'1W'`, `'1M'`, … — 16 values in total, exported as
`type Interval`).

#### `ChartMark`

Event marker attached to the open time of a displayed bar. Requires
`supportsMarks: true` in `DatafeedConfiguration` to be requested.

```ts
export interface ChartMark {
  /** Stable identifier unique within the returned range. */
  id: string
  /** Bar open timestamp in UTC milliseconds. */
  time: number
  /** One or two characters displayed inside the marker. */
  label: string
  /** CSS color used for the marker fill. */
  color: string
  /** Plain text lines shown in event details. */
  text: readonly string[]
}
```

#### `TimescaleMark` and `TimescaleMarkShape`

Event marker displayed in the strip above the time axis. Requires
`supportsTimescaleMarks: true` in `DatafeedConfiguration` to be requested.

```ts
export type TimescaleMarkShape = 'circle' | 'square' | 'diamond' | 'triangle'

export interface TimescaleMark {
  /** Stable identifier unique within the returned range. */
  id: string
  /** Event timestamp in UTC milliseconds. */
  time: number
  /** One or two characters displayed inside the marker. */
  label: string
  /** CSS color used for the marker. */
  color: string
  /** Geometric marker style. */
  shape: TimescaleMarkShape
  /** Plain text lines shown in event details. */
  tooltip: readonly string[]
}
```

### `Datafeed` interface

A source of historical and live one-minute OHLCV bars.

```ts
export interface Datafeed {
  /** Resolve when the source is ready to accept requests. */
  onReady(): Promise<DatafeedConfiguration>
  /** Return matching symbols, or an empty array when none match. */
  searchSymbols(query: string): Promise<readonly SymbolSearchResult[]>
  /** Resolve a unique symbol key or reject an unknown key. */
  resolveSymbol(symbol: string): Promise<SymbolInfo>
  /** Return finite OHLCV values aligned to UTC minute boundaries. */
  getBars(info: SymbolInfo, request: HistoryRequest): Promise<HistoryResult>
  /** Return events attached to displayed bar opens in the requested range. */
  getMarks?(
    info: SymbolInfo,
    request: MarkRequest,
  ): Promise<readonly ChartMark[]>
  /** Return events anchored anywhere in the requested time-axis range. */
  getTimescaleMarks?(
    info: SymbolInfo,
    request: MarkRequest,
  ): Promise<readonly TimescaleMark[]>
  /** Send complete snapshots replacing the latest minute or starting a new one. */
  subscribeBars(
    info: SymbolInfo,
    onBar: (bar: Bar) => void,
    subscriberId: string,
    onStatus?: (status: DatafeedStreamStatus) => void,
  ): void
  /** Stop only the subscription registered with this ID. */
  unsubscribeBars(subscriberId: string): void
}
```

Method-by-method notes:

| Method              | Signature                                                                                                                        | Notes                                                                                                                                                                                                                                                                                        |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onReady`           | `() => Promise<DatafeedConfiguration>`                                                                                           | Called once per connection. Resolve with `baseInterval: '1m'`; anything else fails connection setup.                                                                                                                                                                                         |
| `searchSymbols`     | `(query: string) => Promise<readonly SymbolSearchResult[]>`                                                                      | Powers symbol search and the **Compare** dialog. Resolve with an empty array when nothing matches; never reject.                                                                                                                                                                             |
| `resolveSymbol`     | `(symbol: string) => Promise<SymbolInfo>`                                                                                        | Reject for unknown keys — the chart then shows the connection error.                                                                                                                                                                                                                         |
| `getBars`           | `(info: SymbolInfo, request: HistoryRequest) => Promise<HistoryResult>`                                                          | Pages are validated: ascending unique minute timestamps, `bar.time < request.to`, finite OHLCV. An invalid page keeps loaded bars and shows the history error. Pages can request up to 10,080 minutes (`from` to `to`).                                                                      |
| `getMarks`          | `(info: SymbolInfo, request: MarkRequest) => Promise<readonly ChartMark[]>`                                                      | Optional. Only called when `DatafeedConfiguration.supportsMarks` is `true`.                                                                                                                                                                                                                  |
| `getTimescaleMarks` | `(info: SymbolInfo, request: MarkRequest) => Promise<readonly TimescaleMark[]>`                                                  | Optional. Only called when `DatafeedConfiguration.supportsTimescaleMarks` is `true`.                                                                                                                                                                                                         |
| `subscribeBars`     | `(info: SymbolInfo, onBar: (bar: Bar) => void, subscriberId: string, onStatus?: (status: DatafeedStreamStatus) => void) => void` | Register one subscription. `onBar` receives complete one-minute snapshots (revisions of the current minute replace it). Call `onStatus` with `'connected'` or `'disconnected'` to report stream state; if not reported, the chart assumes connected. Throwing marks the stream disconnected. |
| `unsubscribeBars`   | `(subscriberId: string) => void`                                                                                                 | Stop only the subscription registered with this exact ID.                                                                                                                                                                                                                                    |

### `createSyntheticDatafeed`

```ts
export function createSyntheticDatafeed(): Datafeed
```

Creates an offline `Datafeed` with a rolling 30-day one-minute history for the
deterministic `DEMO`, `ACME` and `ALT` symbols. It streams full one-minute
snapshots once per second and uses no network. The instance keeps its own
subscriber registry and interval timer, so a component should create one feed
(e.g. in a module constant or `useMemo`) and reuse it.

## Minimal custom Datafeed example

A runnable implementation covering the required methods, history paging and
live updates:

```tsx
import {
  createRoot,
  TradingChart,
  type Bar,
  type Datafeed,
  type DatafeedConfiguration,
  type HistoryRequest,
  type HistoryResult,
  type SymbolInfo,
  type SymbolSearchResult,
} from 'trading-chart-pro'

const SYMBOLS: readonly SymbolSearchResult[] = [
  { symbol: 'FOO', description: 'Foo Inc.', exchange: 'DEMO', type: 'stock' },
  { symbol: 'BAR', description: 'Bar Ltd.', exchange: 'DEMO', type: 'stock' },
]

const MINUTE = 60_000
const bars = new Map<number, Bar>()
let nextMinute = Math.floor(Date.now() / MINUTE)
for (let i = 0; i < 3_000; i++) {
  const price = 100 + Math.sin(i / 20) * 5
  bars.set(nextMinute++, {
    time: 0,
    open: price,
    high: price + 1,
    low: price - 1,
    close: price,
    volume: 1_000,
  })
}
// Fix timestamps now that minute keys are known.
for (const [minute, bar] of bars)
  bars.set(minute, { ...bar, time: minute * MINUTE })

const subscribers = new Map<
  string,
  {
    onBar: (bar: Bar) => void
    onStatus?: (s: 'connected' | 'disconnected') => void
  }
>()
let timer: ReturnType<typeof setInterval> | undefined
let lastMinute = Math.floor(Date.now() / MINUTE) - 1

const feed: Datafeed = {
  async onReady(): Promise<DatafeedConfiguration> {
    return { baseInterval: '1m' }
  },

  async searchSymbols(query: string): Promise<readonly SymbolSearchResult[]> {
    return SYMBOLS.filter((s) =>
      s.symbol.toLowerCase().includes(query.toLowerCase()),
    )
  },

  async resolveSymbol(symbol: string): Promise<SymbolInfo> {
    const match = SYMBOLS.find((s) => s.symbol === symbol)
    if (!match) throw new Error(`Unknown symbol: ${symbol}`)
    return {
      ...match,
      timezone: 'UTC',
      session: '24x7',
      priceScale: 100,
      minMove: 1,
    }
  },

  async getBars(
    info: SymbolInfo,
    request: HistoryRequest,
  ): Promise<HistoryResult> {
    const page = [...bars.values()]
      .filter((bar) => bar.time >= request.from && bar.time < request.to)
      .sort((a, b) => a.time - b.time)
    if (page.length > 0) return { bars: page, noData: false }
    const oldest = Math.min(...bars.keys()) * MINUTE
    return { bars: [], noData: request.from <= oldest }
  },

  subscribeBars(info, onBar, subscriberId, onStatus) {
    subscribers.set(subscriberId, { onBar, onStatus })
    onStatus?.('connected')
    timer ??= setInterval(() => {
      lastMinute += 1
      const price = 100 + Math.random() * 10
      const bar: Bar = {
        time: lastMinute * MINUTE,
        open: price,
        high: price + 1,
        low: price - 1,
        close: price,
        volume: 1_000,
      }
      bars.set(lastMinute, bar)
      for (const { onBar } of subscribers.values()) onBar(bar)
    }, 1_000)
  },

  unsubscribeBars(subscriberId) {
    subscribers.delete(subscriberId)
    if (subscribers.size === 0 && timer) {
      clearInterval(timer)
      timer = undefined
    }
  },
}

export function App() {
  return (
    <div style={{ height: 760 }}>
      <TradingChart datafeed={feed} symbol="FOO" defaultInterval="5m" />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
```

## Streaming subscribe / unsubscribe

`subscribeBars` registers one listener per `subscriberId`; the chart calls
`unsubscribeBars` with the same ID when the symbol, feed or interval changes
or the chart unmounts. Feed authors only need to honour the ID contract —
the chart never passes the same ID twice concurrently, and generates fresh
IDs on stream retries:

```tsx
import { useEffect, useState } from 'react'
import {
  createSyntheticDatafeed,
  type Bar,
  type Datafeed,
  type DatafeedConfiguration,
  type DatafeedStreamStatus,
  type HistoryRequest,
  type HistoryResult,
  type SymbolInfo,
  type SymbolSearchResult,
} from 'trading-chart-pro'

function makeFeed(): Datafeed {
  const subscribers = new Map<
    string,
    { onBar: (bar: Bar) => void; onStatus?: (s: DatafeedStreamStatus) => void }
  >()
  let timer: ReturnType<typeof setInterval> | undefined
  const base: Datafeed = createSyntheticDatafeed()

  return {
    async onReady(): Promise<DatafeedConfiguration> {
      return base.onReady()
    },
    async searchSymbols(query: string): Promise<readonly SymbolSearchResult[]> {
      return base.searchSymbols(query)
    },
    async resolveSymbol(symbol: string): Promise<SymbolInfo> {
      return base.resolveSymbol(symbol)
    },
    async getBars(
      info: SymbolInfo,
      request: HistoryRequest,
    ): Promise<HistoryResult> {
      return base.getBars(info, request)
    },
    subscribeBars(info, onBar, subscriberId, onStatus) {
      subscribers.set(subscriberId, { onBar, onStatus })
      // Your own transport: e.g. a WebSocket per subscriber.
      base.subscribeBars(info, onBar, subscriberId, onStatus)
    },
    unsubscribeBars(subscriberId) {
      subscribers.delete(subscriberId)
      base.unsubscribeBars(subscriberId)
    },
  }
}

const feed = makeFeed()

export function StreamMonitor() {
  const [status, setStatus] = useState<DatafeedStreamStatus | null>(null)
  const [lastBar, setLastBar] = useState<Bar | null>(null)

  useEffect(() => {
    let cancelled = false
    const subscriberId = 'monitor-demo'
    let info: SymbolInfo | undefined

    void feed.resolveSymbol('DEMO').then((resolved) => {
      if (cancelled) return
      info = resolved
      feed.subscribeBars(
        resolved,
        (bar) => setLastBar(bar),
        subscriberId,
        (s) => setStatus(s),
      )
    })

    return () => {
      cancelled = true
      if (info) feed.unsubscribeBars(subscriberId)
    }
  }, [])

  return (
    <div>
      <p>Stream status: {status ?? 'pending'}</p>
      {lastBar && (
        <p>
          {lastBar.time} close={lastBar.close}
        </p>
      )}
    </div>
  )
}
```

## Optional markers example

A feed that opts into event markers declares both flags in `onReady()` and
implements the optional methods:

```tsx
import {
  TradingChart,
  type ChartMark,
  type Datafeed,
  type DatafeedConfiguration,
  type HistoryRequest,
  type HistoryResult,
  type MarkRequest,
  type SymbolInfo,
  type SymbolSearchResult,
  type TimescaleMark,
} from 'trading-chart-pro'

const feed: Datafeed = {
  async onReady(): Promise<DatafeedConfiguration> {
    return {
      baseInterval: '1m',
      supportsMarks: true,
      supportsTimescaleMarks: true,
    }
  },
  async searchSymbols(query: string): Promise<readonly SymbolSearchResult[]> {
    return query === '' || 'DEMO'.includes(query.toUpperCase())
      ? [
          {
            symbol: 'DEMO',
            description: 'Demo',
            exchange: 'DEMO',
            type: 'stock',
          },
        ]
      : []
  },
  async resolveSymbol(symbol: string): Promise<SymbolInfo> {
    if (symbol !== 'DEMO') throw new Error(`Unknown symbol: ${symbol}`)
    return {
      symbol: 'DEMO',
      description: 'Demo',
      exchange: 'DEMO',
      type: 'stock',
      timezone: 'UTC',
      session: '24x7',
      priceScale: 100,
      minMove: 1,
    }
  },
  async getBars(
    info: SymbolInfo,
    request: HistoryRequest,
  ): Promise<HistoryResult> {
    return { bars: [], noData: true }
  },
  async getMarks(
    info: SymbolInfo,
    request: MarkRequest,
  ): Promise<readonly ChartMark[]> {
    return [
      {
        id: 'earnings-1',
        time: request.from,
        label: 'E',
        color: '#f59e0b',
        text: ['Earnings call', 'Q3 results published'],
      },
    ]
  },
  async getTimescaleMarks(
    info: SymbolInfo,
    request: MarkRequest,
  ): Promise<readonly TimescaleMark[]> {
    return [
      {
        id: 'split-1',
        time: request.from,
        label: 'S',
        color: '#3b82f6',
        shape: 'diamond',
        tooltip: ['Stock split', '2:1 split effective'],
      },
    ]
  },
  subscribeBars(info, onBar, subscriberId, onStatus) {
    onStatus?.('connected')
  },
  unsubscribeBars(subscriberId) {},
}

export function MarkedChart() {
  return (
    <div style={{ height: 760 }}>
      <TradingChart datafeed={feed} symbol="DEMO" defaultInterval="1h" />
    </div>
  )
}
```
