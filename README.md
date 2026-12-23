# @shiye515/trading-chart

React component library for trading charts, written in TypeScript and
published to npm.

> Work in progress. The package ships a `TradingChart` candlestick chart and
> a `Hello` placeholder that proves the build pipeline.

## Requirements

- Node.js 22 or later
- pnpm 11 or later

## Setup

```sh
pnpm install
```

## Install

```sh
npm install @shiye515/trading-chart
```

## Usage

The package ships ES module and CommonJS entry points with type
declarations. Your app provides React 18 or 19 and the matching React DOM version.

`TradingChart` renders a candlestick chart with a volume overlay, price and
time axes, a crosshair, and pan/zoom interactions. Without props it shows a
built-in synthetic demo series, so no data feed is required:

```tsx
import { TradingChart, type Bar } from '@shiye515/trading-chart'

const bars: Bar[] = [
  {
    time: 1767225600000,
    open: 100,
    high: 112,
    low: 98,
    close: 110,
    volume: 300,
  },
  {
    time: 1767229200000,
    open: 110,
    high: 113,
    low: 104,
    close: 105,
    volume: 500,
  },
]

export default function App() {
  return (
    <div style={{ height: 760 }}>
      <TradingChart data={bars} symbol="ACME" theme="dark" />
    </div>
  )
}
```

The component fills its parent's width and height. `Bar.time` is the bar
open time in milliseconds (UTC), and bars must be strictly ascending in time.

### Multi-chart grids

`TradingChartGrid` arranges independent chart children in one, two-column,
two-row or four-chart layouts. Presets are disabled until enough charts are
provided. Hidden panels stay mounted, so each chart retains its viewport,
drawings and indicators when the layout changes.

```tsx
import { TradingChart, TradingChartGrid } from '@shiye515/trading-chart'

export default function MultiChart() {
  return (
    <div style={{ height: 900 }}>
      <TradingChartGrid defaultLayout="twoColumns">
        <TradingChart symbol="DEMO" />
        <TradingChart symbol="ACME" defaultInterval="1h" />
      </TradingChartGrid>
    </div>
  )
}
```

Use `layout` with `onLayoutChange` for controlled layouts, or
`defaultLayout` for an internally managed selector. Grid selection is not
stored as part of an individual chart's saved layout. Use Save / Chart grid
layouts to persist the preset, split ratios and each child chart's state as a
named workspace. Workspace storage defaults to browser `localStorage`; pass a
`ChartGridWorkspaceStorage` adapter to `gridLayoutStorage`, or pass `null` to
disable it. Workspace restore requires the same number of `TradingChart`
children as the saved workspace.
Set `syncCrosshair` to broadcast the hovered UTC bar time to visible sibling
charts. Each receiver snaps to its nearest visible bar, displays a vertical
guide and updates its own legend values without changing its price scale or
viewport. It is disabled by default; drawing, axis and touch interactions stay
local to each chart.
Set `syncInterval` to propagate a period chosen from a visible chart's interval
menu or range tab to visible siblings. Each chart still uses its own symbol and
datafeed; controlled interval props continue to follow their owner's callback.
It is disabled by default, and only the period (not the selected range span) is
synchronized.
Set `syncTimeScale` to synchronize the UTC time window after normal cursor-mode
drag panning or wheel zoom. Each panel maps that range to its own bars and keeps
its price scale; a panel with insufficient history keeps its current view. This
option is disabled by default and does not link touch, replay or drawing tools.
Set `syncPriceScale` to share a manually dragged price range with visible
panels for the same symbol. Receivers keep their own axis mode, side and
inversion; different symbols are unaffected. It is disabled by default and
does not synchronize auto-scale toggles.
Set `syncSymbol` to propagate a symbol chosen from one visible chart's search to
visible datafeed-backed siblings. Each panel resolves the symbol through its
own feed and keeps its interval, style, indicators and price-scale settings.
Static-data and built-in-only panels are unaffected; the option is disabled by
default.
To make symbol selection controlled, supply both `symbol` and
`onSymbolChange`. Search, grid-link and layout-restore actions report the
requested ticker; the displayed symbol follows the prop after the parent
updates it. With no `symbol` prop, the chart continues to update locally and an
optional callback only observes selections.
When separate indicator panes are visible, drag their horizontal separators or
focus one and press ArrowUp/ArrowDown to resize neighboring panes. Heights are
clamped to preserve a usable price pane and indicator panes, and saved chart
layouts restore the resized proportions.

To use a custom `Storage` implementation:

```tsx
import {
  createLocalStorageChartGridWorkspaceStorage,
  TradingChartGrid,
} from '@shiye515/trading-chart'

const gridLayoutStorage = createLocalStorageChartGridWorkspaceStorage(
  window.localStorage,
)

<TradingChartGrid gridLayoutStorage={gridLayoutStorage}>
  {/* TradingChart children */}
</TradingChartGrid>
```

Drag a separator to resize a split, or focus it and use the matching arrow keys;
each side remains between 20% and 80% of the available space.
Use a visible panel's Focus control to expand it across the grid, then choose
Restore chart grid to return to the previous preset and split proportions.

In a CommonJS project:

```js
const { TradingChart } = require('@shiye515/trading-chart')
```

### Chart options

All props are optional. The chart injects its styles on mount. Each instance
can switch between light and dark themes without resetting the viewport.

| Prop                           | Type                                          | Default or behavior                                                         |
| ------------------------------ | --------------------------------------------- | --------------------------------------------------------------------------- |
| `data`                         | `readonly Bar[]`                              | Omit for deterministic synthetic OHLCV data.                                |
| `className`                    | `string`                                      | Extra classes on the chart group.                                           |
| `theme`                        | `'light'` or `'dark'`                         | `'light'`                                                                   |
| `watermark`                    | `string`                                      | Optional low-contrast text centered over the price plot.                    |
| `pricePrecision`               | `number`                                      | Optional 0–10 decimal places for displayed primary prices.                  |
| `kagiReversalPercent`          | `number`                                      | `1`; Kagi reversal percentage, valid from 0.1 to 50.                        |
| `pointAndFigureBoxSizePercent` | `number`                                      | `1`; fixed Point & Figure box size as a percent of the first valid close.   |
| `pointAndFigureReversalBoxes`  | `number`                                      | `3`; integer 2–10 boxes required to reverse an X/O column.                  |
| `rangeBarSizePercent`          | `number`                                      | `1`; fixed Range bar span as a percent of the first valid close.            |
| `symbol`                       | `string`                                      | `'DEMO'` in the toolbar and accessible name.                                |
| `symbolDescription`            | `string`                                      | `'Demo'` in the legend.                                                     |
| `exchange`                     | `string`                                      | `'Synthetic'` in the legend.                                                |
| `defaultInterval`              | `Interval`                                    | `'1h'` for an uncontrolled chart.                                           |
| `defaultVisibleBars`           | `number`                                      | `650`; integer 1–6,000 for default/reset view and initial Datafeed history. |
| `interval`                     | `Interval`                                    | Controls the selected interval.                                             |
| `onIntervalChange`             | `(next: Interval) => void`                    | Receives a selection from the toolbar, legend or range tabs.                |
| `visibleTimeRange`             | `TimeRange`                                   | Controls the visible UTC millisecond range when supplied.                   |
| `onVisibleTimeRangeChange`     | `(range: TimeRange) => void`                  | Receives pan/zoom requests or observes local range changes.                 |
| `onCrosshairMove`              | `(event: CrosshairMoveEvent \| null) => void` | Reports the local or synchronized crosshair.                                |
| `crosshairColor`               | `string`                                      | Crosshair stroke color; defaults to the current theme.                      |
| `crosshairLineStyle`           | `'solid'`, `'dashed'` or `'dotted'`           | Crosshair stroke style; `'dashed'` by default.                              |
| `onBarClick`                   | `(event: BarClickEvent) => void`              | Reports a completed Cursor-mode bar click or tap.                           |
| `onPriceAlert`                 | `(event: PriceAlertEvent) => void`            | Reports each one-shot local price-alert crossing.                           |
| `layoutStorage`                | `LayoutStorage \| null`                       | Omit for browser `localStorage`; pass `null` to disable it.                 |
| `indicatorTemplateStorage`     | `IndicatorTemplateStorage \| null`            | Omit for browser `localStorage`; pass `null` to disable templates.          |

Invalid or fractional `defaultVisibleBars` values fall back to 650. An explicit
`visibleTimeRange` controls the viewport when supplied.

When `pricePrecision` is omitted and a Datafeed resolves symbol tick metadata,
raw-price labels use the decimal places required by `minMove / priceScale`.
Percent and indexed-to-100 axis labels keep their scale-based precision. Static
data or feeds without usable tick metadata retain automatic tick-step
formatting; an explicit `pricePrecision` always takes precedence.

Crosshair color and line style affect local and synchronized guide strokes;
they do not change crosshair labels or callback values.

The exported `Interval` type distinguishes minutes (`m`) from months (`M`).

| Group           | Values                                |
| --------------- | ------------------------------------- |
| Minutes         | `1m`, `3m`, `5m`, `15m`, `30m`, `45m` |
| Hours           | `1h`, `2h`, `3h`, `4h`                |
| Days and longer | `1D`, `1W`, `1M`, `3M`, `6M`, `12M`   |

`<TradingChart />` generates up to 6,000 bars or 20 years per interval,
whichever comes first. Each interval has its own independent synthetic series.
The chart makes no network requests. Changing intervals keeps the visible
time window when the new history covers it. Range tabs pick both an interval
and a time window in uncontrolled demo mode.

For external data, pass both `interval` and `onIntervalChange` to enable
interval selection. Update `interval` and `data` together with matching bars.
Controlled range tabs only request an interval change.

`TimeRange` contains UTC millisecond `from` and `to` values. When
`visibleTimeRange` is supplied, pan, zoom and grid-sync requests are reported
through `onVisibleTimeRangeChange`; the chart keeps the prop range until the
parent updates it. With only the callback, the chart stays locally interactive
and reports the resulting range. Requested ranges must map to loaded bars; the
chart does not fetch history for this prop.

`onCrosshairMove` reports a `CrosshairMoveEvent` with UTC millisecond `time`,
the raw primary `bar`, and the original `price`. The price is `null` over an
indicator pane or a vertical-only synchronized crosshair; the callback receives
`null` when the crosshair clears. A simple state binding looks like this:

```tsx
import { useState } from 'react'
import { TradingChart, type CrosshairMoveEvent } from '@shiye515/trading-chart'

function QuoteChart() {
  const [crosshair, setCrosshair] = useState<CrosshairMoveEvent | null>(null)
  return <TradingChart onCrosshairMove={setCrosshair} />
}
```

`onBarClick` reports a completed primary click or tap in Cursor mode with a
`BarClickEvent` containing the raw bar, UTC time and original price. It does not
fire for drags, axes, drawing interactions or Bar Replay start selection; an
indicator-pane click reports `price: null`.

```tsx
import { useState } from 'react'
import { TradingChart, type BarClickEvent } from '@shiye515/trading-chart'

function BarInspector() {
  const [selected, setSelected] = useState<BarClickEvent | null>(null)
  return <TradingChart onBarClick={setSelected} />
}
```

`onPriceAlert` is called once when a local alert crosses after creation. Its
`PriceAlertEvent` contains the alert id, symbol, threshold, direction, UTC bar
time and raw triggering bar. For example, a host can forward the event to its
own notification system:

```tsx
import { TradingChart, type PriceAlertEvent } from '@shiye515/trading-chart'

function QuoteChart() {
  const handlePriceAlert = (event: PriceAlertEvent) => {
    console.info(`${event.symbol} crossed ${event.price}`, event.bar)
  }
  return <TradingChart onPriceAlert={handlePriceAlert} />
}
```

The initial view shows the latest 650 bars, or fewer for short series and
narrow plots. Drag horizontally to browse history, scroll to zoom at the
pointer, and double-click to reset. Replacing `data` also resets the view.
When the latest loaded bar is outside the visible window, **Go to latest bar**
appears in the bottom toolbar. It returns to the newest loaded bar without
resetting horizontal zoom or price-scale settings. In controlled
`visibleTimeRange` mode, it reports a range request and waits for the prop to
change.
Controls that require a connected datafeed, configured storage or a supported
browser API stay disabled with a tooltip that explains the requirement.

### Saved chart layouts

The **Save** and **Chart layouts** toolbar buttons save, list, load and delete
named chart layouts. The default store uses browser `localStorage` and is
available after the component mounts; server rendering does not access browser
storage. Pass `layoutStorage={null}` to disable layout persistence, or provide a
stable `LayoutStorage` adapter for a host-managed store.

A layout stores the symbol, interval, chart style, theme, price scale, display
timezone, session mode, status-line options, indicators and drawings. It does
not contain market bars, Datafeed functions or the visible time range. Loading
a layout uses the current data source and returns to its latest-data view; an
explicit `data` prop remains authoritative. Controlled `interval`, `chartStyle`
and `indicators` values are requested through their existing change callbacks
and remain controlled by the parent.

`ChartLayoutRecord.content` is a versioned opaque JSON string. Custom adapters
should store and return it without modifying it:

```tsx
import {
  TradingChart,
  type ChartLayoutRecord,
  type LayoutStorage,
} from '@shiye515/trading-chart'

const records = new Map<string, ChartLayoutRecord>()
const layoutStorage: LayoutStorage = {
  async list() {
    return [...records.values()].map(({ id, name, updatedAt }) => ({
      id,
      name,
      updatedAt,
    }))
  },
  async get(id) {
    return records.get(id) ?? null
  },
  async save(record) {
    records.set(record.id, record)
  },
  async delete(id) {
    records.delete(id)
  },
}

export function App() {
  return (
    <div style={{ height: 760 }}>
      <TradingChart layoutStorage={layoutStorage} />
    </div>
  )
}
```

The `Map` adapter above is memory-only and resets when the page reloads. Use a
persistent adapter (for example, one backed by `localStorage` or your own
service) when layouts must survive restarts. The built-in default already uses
browser `localStorage`.

Storage errors, including local storage quota errors, appear in the layout
dialog and do not clear the current chart.

### Chart snapshots

The **Snapshot** toolbar menu offers **Download image** and **Copy image**. Both
export the current main and overlay canvases as a PNG at the chart's rendered
pixel resolution. The image contains canvas-rendered series, axes, indicators,
drawings and crosshair; it excludes toolbar controls, the HTML legend and event
marker buttons. Copy image is disabled when the browser does not support PNG
clipboard writes. Snapshots are handled locally and are not uploaded.

### Chart data export

Choose **Export chart data** from the plot context menu or Quick Search to
download the currently loaded primary OHLCV bars as CSV. Rows are ordered by
time and use ISO 8601 UTC timestamps; the filename includes the symbol and
interval. The export uses the selected interval and session, does not fetch
additional history, and keeps source bars unchanged by Renko, Heikin Ashi or
other chart styles. During Bar Replay, it includes only bars through the replay
cursor.

### Minute datafeeds

Keep the datafeed instance stable across renders. The optional synthetic
feed runs offline, serves a rolling 30-day history and updates each second. It
provides deterministic DEMO, ACME and ALT symbols for testing comparisons.

```tsx
import { TradingChart, createSyntheticDatafeed } from '@shiye515/trading-chart'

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

### Compare symbols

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

### Timezones and trading sessions

Feed charts initially use the resolved symbol's `timezone`; static and offline
charts use UTC. Choose UTC, Exchange or any IANA timezone from the searchable
Timezone control. Axis ticks and crosshair labels use this display zone. Bar
timestamps, UTC aggregation boundaries and the Go To date/time input remain UTC.
At a daylight-saving clock repeat, labels include the UTC offset so the two
local times remain distinguishable.

When a feed supplies a valid non-`24x7` regular session, the Session control starts in
Regular mode. Its `SymbolInfo.session` accepts `HHmm-HHmm[:days]` segments
separated by semicolons; day codes use `1=Sunday` through `7=Saturday`, and an
omitted mask means every day. For example, `0930-1600:23456` describes a
weekday session. Segments may cross midnight. Regular mode filters source
minutes to that session in the exchange timezone before interval aggregation.
Extended mode filters to a valid non-`24x7` `SymbolInfo.extendedSession`
schedule when the feed supplies one; otherwise it shows all returned minutes.
Regular and extended schedule strings share the `HHmm-HHmm[:days]` format and
use the exchange timezone. VWAP resets at the first displayed bar containing
the applicable session open, then falls back to the exchange-local date if the
schedule is missing or invalid. Extended mode does not generate missing bars.

For `24x7`, absent or invalid session metadata, and static `data`, the control
shows **All hours** and does not filter bars. Changing timezone or session mode
does not restart the feed subscription; session changes recalculate visible
bars and indicators from the loaded minute history. Holiday calendars, early
closes and sessions the feed did not return are not inferred.

### Event marks

Datafeeds may opt in to bar marks and time-scale marks independently from
`onReady()`:

```ts
return {
  baseInterval: '1m',
  supportsMarks: true,
  supportsTimescaleMarks: true,
}
```

Implement the corresponding optional `getMarks(info, request)` and
`getTimescaleMarks(info, request)` methods. `request.from` is inclusive,
`request.to` is exclusive, both are UTC milliseconds, and `request.interval`
is the selected chart interval. A `ChartMark.time` must match an open time in
that interval; up to ten marks can share a bar. `TimescaleMark.time` may be any
time inside the visible range. Each marker includes a short label, CSS color
and plain-text details; time-scale marks also choose `circle`, `square`,
`diamond` or `triangle`.

The chart requests only the mark types enabled by the flags, updates them when
the visible range, symbol or interval changes, and ignores stale responses.
Theme, style, price-scale and timezone changes reuse the loaded marks. Feeds
that do not opt in, and static `data`, show no markers and trigger no mark
requests.

### Price series styles

The toolbar style menu works with both external and synthetic bars. Use
`defaultChartStyle` for an initial selection. To control the selection,
pass `chartStyle` and update it in `onChartStyleChange`. Changing the style
keeps the time window and active range.

```tsx
import { useState } from 'react'
import { TradingChart, type ChartStyle } from '@shiye515/trading-chart'

export function Chart() {
  const [style, setStyle] = useState<ChartStyle>('area')
  return (
    <div style={{ height: 760 }}>
      <TradingChart chartStyle={style} onChartStyleChange={setStyle} />
    </div>
  )
}
```

| Style family       | `ChartStyle` values                                     |
| ------------------ | ------------------------------------------------------- |
| Bars and candles   | `bars`, `candles` (default), `hollowCandles`, `hlcBars` |
| Lines              | `line`, `lineWithMarkers`, `stepLine`                   |
| Filled series      | `area`, `hlcArea`, `baseline`                           |
| Columns and ranges | `columns`, `highLow`                                    |
| Averaged candles   | `heikinAshi`                                            |
| Price break        | `lineBreak` (three-line reversal)                       |
| Price-based        | `renko` (ATR boxes), `kagi` (percentage reversals)      |
| Column-based       | `pointAndFigure` (X/O boxes, three-box reversal)        |
| Range bars         | `range` (fixed percentage span)                         |

Heikin Ashi displays synthetic prices in the chart, legend and latest price
label. Each close averages the four source prices. Each open averages the
previous derived open and close, starting with the first source open and
close. Highs and lows include the derived candle body. The calculation uses
the entire history and preserves original timestamps and volumes.

Line Break uses a fixed three-line reversal rule on source closes. A line
continues when price moves beyond the latest line in its direction; reversal
requires a close beyond the high or low of the last three generated lines.
Non-triggering source intervals remain empty on the time axis, and their volume
is carried into the next generated line.

Renko derives a trailing simple ATR(14) box size from valid source ranges. A
brick continues after a one-box move and reverses after a two-box move. One
source bar may generate several wickless bricks; source intervals without a
brick are omitted. Brick timestamps stay ordered, with the last brick retaining
the source time. Volume is carried forward across empty intervals, while
indicators continue to use the source OHLCV bars.

Kagi tracks source closes and reverses after a close moves the configured
percentage from the current swing extreme. The default threshold is 1%; values
from 0.1% to 50% are accepted. Yang/Yin line weight changes when a swing breaks
the prior high or low. Volume and indicators continue to use source bars.

Point & Figure uses a fixed box grid anchored at the first valid close. The box
size defaults to 1% of that close; a three-box reversal starts the opposite X/O
column. Configure the box percentage from 0.1 to 50 and the reversal count from
2 to 10. Source volume is accumulated once per active column, while indicators
continue to use source OHLCV.

Range uses a fixed span equal to 1% of the first valid close by default; values
from 0.1% to 50% are accepted. Each complete close-price span creates one
wickless OHLC bar, and one source bar may create several Range bars. Opposite
movement creates bars after one full span from the last generated close. Source
volume is distributed once across generated bars, while indicators continue to
use the original source OHLCV.

### Indicators

The Indicators toolbar opens the built-in studies and any custom definitions
registered for the chart. Studies can be added more than once, edited or
removed from their legend row. Moving Average (SMA), Exponential Moving
Average (EMA), Hull Moving Average (HMA), Kaufman's Adaptive Moving Average (KAMA), Volume Weighted Moving Average (VWMA), VWAP, Pivot Points Standard, Bollinger Bands, Parabolic SAR, Keltner Channels, Donchian Channels, Ichimoku Cloud, Volume Profile, Visible Range and Supertrend overlay the price plot. RSI, True Strength Index (TSI), Chande Momentum Oscillator (CMO), Choppiness Index (CHOP), Bollinger %B, Bollinger Bandwidth, MACD, Percentage Price Oscillator (PPO), TRIX, Awesome Oscillator, Volume,
Stochastic Oscillator, Aroon Indicator, Average True Range, Ultimate Oscillator, Average Directional Index, Vortex Indicator, Commodity Channel Index, Rate of
Change, Stochastic RSI, Money Flow Index, On-Balance Volume, Williams %R,
Chaikin Oscillator, Chaikin Volatility, Chaikin Money Flow, Price Volume Trend, Elder's Force Index and Accumulation/Distribution Line each use a synchronized pane
with their own value axis. Volume draws raw
aggregate volume from a zero baseline,
colored by whether the source bar closed up (or unchanged) or down. The existing
price-pane volume overlay remains on. Volume Profile, Visible Range uses raw
primary bars in the current viewport and estimates each bar's volume uniformly
across its high-low price rows; up/down volume is classified by close direction.
It defaults to 24 rows and a 70% value area. This OHLCV estimate is not a
trade-level or lower-timeframe volume reconstruction.

| Study                          | Default inputs                                    | Output                                                      |
| ------------------------------ | ------------------------------------------------- | ----------------------------------------------------------- |
| `sma`                          | Length 9                                          | Simple average of close                                     |
| `ema`                          | Length 9                                          | EMA, seeded by the first complete SMA                       |
| `hullMovingAverage`            | Length 9                                          | Reduced-lag weighted moving average overlay                 |
| `kaufmanAdaptiveMovingAverage` | ER length 10, fast 2, slow 30                     | Efficiency-ratio adaptive overlay average                   |
| `vwma`                         | Length 20                                         | Rolling close weighted by volume                            |
| `vwap`                         | None                                              | Exchange-local daily typical-price/volume overlay           |
| `pivotPointsStandard`          | None                                              | Previous exchange-local data-day P, R1–R3 and S1–S3 overlay |
| `rsi`                          | Length 14                                         | Wilder relative strength index; flat input is 50            |
| `trueStrengthIndex`            | Long 25, short 13, signal 7                       | Double-smoothed momentum and signal in a -100–100 pane      |
| `chandeMomentumOscillator`     | Length 14                                         | Symmetric gain/loss ratio in a -100–100 pane                |
| `choppinessIndex`              | Length 14                                         | Logarithmic true-range ratio in a 0–100 pane                |
| `bollingerPercentB`            | Length 20, deviation 2                            | Close position within Bollinger bands in a separate pane    |
| `macd`                         | Fast 12, slow 26, signal 9                        | MACD line, signal line and histogram                        |
| `ppo`                          | Fast 12, slow 26, signal 9                        | Percentage EMA difference, signal and histogram             |
| `trix`                         | Length 18, signal 9                               | Triple EMA percentage change and signal                     |
| `awesomeOscillator`            | Fast 5, slow 34                                   | Median-price SMA difference in a zero-centered histogram    |
| `chaikinOscillator`            | Fast 3, slow 10                                   | Fast/slow EMA difference of Accumulation/Distribution Line  |
| `chaikinVolatility`            | Length 10, ROC length 10                          | Percentage change of EMA-smoothed high-low range            |
| `chaikinMoneyFlow`             | Length 20                                         | Rolling money-flow ratio in a signed pane                   |
| `elderForceIndex`              | Length 13                                         | EMA-smoothed close change multiplied by volume              |
| `bollingerBands`               | Length 20, deviation 2                            | SMA basis and upper/lower bands using population deviation  |
| `bollingerBandwidth`           | Length 20, deviation 2                            | Band width as a percentage of its middle band               |
| `donchianChannels`             | Length 20                                         | Rolling highest high, lowest low and midpoint overlay       |
| `ichimokuCloud`                | Conversion 9, base 26, Span B 52, displacement 26 | Tenkan, Kijun, forward cloud and lagging close overlay      |
| `volumeProfileVisibleRange`    | Rows 24, value area 70%                           | Visible raw OHLCV volume-at-price estimate with POC/VA      |
| `supertrend`                   | ATR 10, multiplier 3                              | ATR-based trailing trend overlay                            |
| `parabolicSar`                 | Step 0.02, maximum 0.2                            | Trend-following stop and reversal overlay                   |
| `keltnerChannels`              | EMA 20, ATR 10, multiplier 2                      | EMA basis with ATR-width upper/lower bands                  |
| `volume`                       | None                                              | Separate up/down volume histogram                           |
| `stochastic`                   | Lookback 14, %K 3, %D 3                           | Smoothed %K and %D in a 0–100 pane                          |
| `stochasticRsi`                | RSI 14, Stoch 14, K/D 3/3                         | Stochastic RSI %K and %D in a 0–100 pane                    |
| `aroon`                        | Length 25                                         | Aroon Up/Down in a 0–100 pane with 30/70 guides             |
| `williamsR`                    | Length 14                                         | Williams %R in a fixed -100–0 pane                          |
| `atr`                          | Length 14                                         | Wilder-smoothed Average True Range                          |
| `ultimateOscillator`           | Short 7, medium 14, long 28                       | Weighted buying-pressure ratios in a 0–100 pane             |
| `averageDirectionalIndex`      | Length 14                                         | ADX, +DI and −DI in a 0–100 pane with a 25 guide            |
| `vortex`                       | Length 14                                         | +VI/−VI movement ratios with a 1.0 guide                    |
| `cci`                          | Length 20                                         | Typical Price deviation from its mean in CCI units          |
| `roc`                          | Length 12                                         | Percent change from the close `Length` bars earlier         |
| `mfi`                          | Length 14                                         | Volume-weighted money flow in a 0–100 pane                  |
| `obv`                          | None                                              | Cumulative volume by close direction                        |
| `priceVolumeTrend`             | None                                              | Cumulative volume weighted by percentage close change       |
| `accumulationDistribution`     | None                                              | Cumulative volume weighted by close location in each bar    |

Ichimoku Cloud calculates Tenkan-sen, Kijun-sen, Senkou Span A/B and Chikou
Span from source OHLC bars. Senkou spans project forward by the configured
displacement and the close-based Chikou line projects backward. The cloud uses
translucent bullish/bearish fills and is clipped to the current plot without
creating bars or changing the viewport.

Bollinger %B reports `(close - lowerBand) / (upperBand - lowerBand)` using a
20-bar population-standard-deviation band by default. A flat band returns 0.5;
the separate pane marks 0 and 1 and keeps values outside those guides visible.

Bollinger Bandwidth reports `100 × (upperBand - lowerBand) / middleBand`, using
the same 20-bar, 2-deviation population bands by default. Flat bands return 0;
windows whose middle band is zero remain blank. Its separate pane includes zero.

Percentage Price Oscillator (PPO) expresses the fast/slow EMA difference as a
percentage of the slow EMA. It defaults to lengths 12/26/9 for fast, slow and
signal; the signed pane includes a zero baseline and leaves values blank while
EMAs warm up or when the slow EMA is zero.

True Strength Index (TSI) double-smooths close momentum and absolute momentum,
then divides the former by the latter. It defaults to long/short/signal lengths
25/13/7, returns 0 for a flat denominator, and marks zero and ±25 on a fixed
-100 to 100 pane.

Chande Momentum Oscillator compares the sum of gains and losses over 14 close
changes, scaled by their combined sum. It ranges from -100 to 100, returns zero
when the window is flat, and marks zero and ±50 on a fixed signed pane.

Choppiness Index compares summed true range with the full high-low span across
14 bars using a logarithmic ratio. It uses a fixed 0–100 pane with 38.2 and 61.8
guides; a flat range or invalid OHLC window remains blank.

TRIX applies three consecutive EMAs to close, then reports the one-bar
percentage change of the final EMA. It defaults to an 18-bar EMA length and a
9-bar signal EMA; invalid close data restarts all stages and signal warm-up.

Awesome Oscillator subtracts the 34-bar simple average of median price
`(high + low) / 2` from its 5-bar average. The separate histogram uses zero as
its baseline; invalid OHLC windows remain blank until both averages warm up.

Stochastic Oscillator compares each close with the highest high and lowest low
in its lookback window. %K is the raw range position smoothed over its own
period; %D is a further simple average of %K. The pane marks the 20 and 80
reference levels. If a lookback window has invalid OHLC data, its output is
blank; a flat high/low range produces a neutral raw value of 50.

Stochastic RSI applies a stochastic range to Wilder RSI, then smooths %K and %D.
It defaults to RSI/stochastic lengths 14/14 and K/D smoothing 3/3; a flat RSI
range produces neutral 50, and the separate pane marks 20 and 80.

Volume Weighted Moving Average uses `sum(close × volume) / sum(volume)` over
its lookback window. It defaults to 20 bars; windows with invalid closes,
negative or invalid volume, or zero total volume remain blank until a complete
valid window is available.

VWAP weights typical price `(high + low + close) / 3` by volume. In Regular
mode it resets at the regular session open; in Extended mode it uses
`SymbolInfo.extendedSession` when provided. Reset occurs in the first display
bar whose interval bucket contains the open (for example, a 1h bar starting at
09:00 contains a 09:30 open). Missing/invalid schedules and 24x7 feeds use
exchange-local date boundaries; static data falls back to UTC. Zero-volume bars
keep the current value, while invalid bars do not change the cumulative total.

Pivot Points Standard groups bars by `IndicatorCalculationContext.timeZone`
(UTC when omitted), then calculates the next data day's seven levels from the
previous day's high, low and last valid close. It draws P, R1–R3 and S1–S3 on
the price pane; the first loaded day remains blank and invalid HLC bars are
ignored.

Hull Moving Average combines a half-length WMA and full-length WMA, then
smooths their doubled difference with a square-root-length WMA. Component
lengths use nearest-integer rounding; the default length is 9.

Kaufman's Adaptive Moving Average seeds with a 10-bar SMA, then adjusts its
smoothing from the ratio of net price change to total movement. Fast/slow
lengths default to 2/30; invalid closes restart the seed warm-up.

Aroon Up and Down measure how many bars have elapsed since the most recent
rolling high and low. The default length is 25 (26 bars including the current
bar); the fixed 0–100 pane marks the 30 and 70 levels.

Average True Range uses the largest of the current high-low range and its gaps
from the previous close. Its first value is the average of a complete period of
True Range values; later values use Wilder smoothing. After invalid OHLC data,
the indicator restarts its warm-up from the next valid bar.

Ultimate Oscillator combines buying-pressure/true-range ratios over 7, 14 and
28 bars with weights 4, 2 and 1. Its fixed 0–100 pane marks 30 and 70; flat
windows contribute a zero ratio and invalid OHLC restarts all three windows.

Average Directional Index (ADX) smooths positive and negative directional
movement and true range with Wilder's method. It displays +DI, −DI and ADX on a
fixed 0–100 axis with a 25 trend-strength guide; invalid OHLC resets its seed.

Vortex Indicator divides rolling positive and negative high/low movement sums
by the matching true-range sum. It defaults to 14 bars, needs a prior valid bar
for movement, and marks the 1.0 level in its separate pane.

Commodity Channel Index uses Typical Price (high + low + close) / 3 and
normalizes its difference from the period average by mean absolute deviation
and the 0.015 constant. A flat window returns 0. The pane marks -100 and 100;
CCI values beyond those levels remain visible.

Rate of Change compares the current close with the close `Length` bars earlier
and reports the percentage change. Its pane includes a zero baseline for
negative and positive momentum; a zero or invalid reference close produces no
value.

Money Flow Index classifies volume-weighted Typical Price as positive or
negative according to whether Typical Price rose or fell. The pane ranges from
0 to 100 and marks 20 and 80; when both directional flow sums are zero, MFI is 50.

Parabolic SAR initializes its trend from the first two closes, advances toward
the trend extreme using the acceleration factor and reverses when price crosses
the SAR. After invalid OHLC data, it reinitializes from the next two valid bars.

Keltner Channels use an EMA of close as their center and add or subtract the
configured multiple of Wilder ATR for their outer bands. All three lines share
the price scale and remain blank until both EMA and ATR are available.

On-Balance Volume starts at zero, adds volume when the close rises, subtracts it
when the close falls, and holds its value when unchanged. Invalid close or
volume values leave a gap; the next valid bar resumes from the retained total.

Price Volume Trend starts at zero and adds volume multiplied by the close's
percentage change from the previous close. Invalid close/volume bars retain the
running total and rebase the next valid close; a zero reference close creates
a gap for that change. Overflow resets the series to zero.

Donchian Channels plot the highest high and lowest low of the current lookback
window, plus their midpoint. All three lines share the price scale; windows
with invalid high/low values remain blank until a complete valid window returns.

Supertrend builds upper and lower bands around the bar midpoint using ATR. Its
active band trails while the trend continues and reverses when close crosses
the opposite band. It defaults to ATR length 10 and multiplier 3; invalid data
restarts ATR warm-up and trend initialization.

Accumulation/Distribution Line adds each bar's volume weighted by its close
location multiplier, `((close - low) - (high - close)) / (high - low)`. A flat
range contributes zero. Invalid OHLCV bars leave a gap and preserve the running
total; its separate pane includes a zero baseline.

Chaikin Oscillator subtracts the slow EMA of Accumulation/Distribution Line
from its fast EMA. It defaults to lengths 3 and 10, uses full-period SMA seeds,
and marks zero as the center line. Invalid ADL bars restart both EMA warm-ups.

Chaikin Volatility measures the percentage change of a 10-period EMA of the
high-low range against its value 10 bars earlier. Invalid ranges restart warm-up;
a zero reference EMA produces a gap. Its signed pane includes a zero baseline.

Chaikin Money Flow (CMF) uses the close-location multiplier for each bar,
multiplies it by volume, then divides the rolling sum by rolling volume. Its
default length is 20; flat ranges contribute zero flow, and invalid or
zero-volume windows leave gaps. The signed pane includes a zero baseline.

Elder's Force Index multiplies each close-to-close price change by current
volume, then smooths the result with a 13-period EMA. The separate pane includes
a zero baseline; invalid price or volume inputs restart its EMA warm-up.

Williams %R compares the current close with the highest high and lowest low in
its lookback. A flat range returns -50; invalid OHLC windows leave gaps until a
complete valid window is available. The pane marks -80 and -20 on a fixed
-100-to-0 axis.

Indicators calculate over the current interval's aggregated raw OHLCV bars,
independent of the selected chart style. Values before the required warm-up
are blank. Datafeed revisions and history loading recalculate affected values.

Use `defaultIndicators` for initial local studies, or control the active list
with `indicators` and `onIndicatorsChange`:

```tsx
import { useState } from 'react'
import { TradingChart, type IndicatorConfig } from '@shiye515/trading-chart'

export function Chart() {
  const [indicators, setIndicators] = useState<readonly IndicatorConfig[]>([
    { instanceId: 'sma-main', definitionId: 'sma', inputs: { period: 20 } },
    { instanceId: 'rsi-main', definitionId: 'rsi', inputs: { period: 14 } },
  ])
  return (
    <div style={{ height: 760 }}>
      <TradingChart
        indicators={indicators}
        onIndicatorsChange={setIndicators}
      />
    </div>
  )
}
```

An `IndicatorDefinition` provides a unique id, display names, `overlay` or
`separate` placement, numeric inputs, plots and a synchronous pure `calculate`
function. It returns one timestamped `IndicatorPoint` per input bar; each
point maps plot ids to finite values or `null`. Supply custom definitions via
`indicatorDefinitions`. Invalid definitions and thrown calculations are
isolated and do not stop other studies. Calculations run on the main thread;
avoid expensive custom loops for very large histories.

Select **Indicator templates** to save the current nonempty indicator list,
apply a saved list, rename a template or delete it. Templates store definition
ids and input values, so applying one creates fresh indicator instances and
uses definitions registered by the current chart. Templates are stored
separately from chart layouts. By default the chart uses browser `localStorage`;
pass `null` to disable template controls or provide an `IndicatorTemplateStorage`
adapter for application-managed persistence. Use
`createLocalStorageIndicatorTemplateStorage(window.localStorage)` when you want
to construct the browser adapter explicitly.

### Drawings

The left toolbar provides Trend line, Arrow line, Polyline, Horizontal line, Horizontal Ray, Vertical line,
Cross line, Extended line, Ray, Rectangle, Ellipse, Parallel Channel, Gann Box, Andrews' Pitchfork, Triangle pattern,
Head and Shoulders, Double Top/Bottom, Elliott Impulse Wave, Elliott Correction Wave, Fibonacci retracement, Fibonacci Fan, Fibonacci Arcs, Fibonacci Circles, Fibonacci Spiral, Fibonacci Wedge, Gann Fan, Fibonacci Channel, Fibonacci Time Zones and Trend-Based Fib Extension tools. Annotation tools provides Text, Callout, Price Label, Price Note, Brush and Highlighter; Icons provides
Star, Flag, Circle and Arrow markers. Choose line types from the Trend line menu,
Triangle pattern, Head and Shoulders, Double Top/Bottom, Elliott Impulse Wave or Elliott Correction Wave from Patterns, and Rectangle, Ellipse, Parallel Channel or Andrews' Pitchfork from Geometric shapes. Trend lines,
Arrow lines, Extended lines, Rays, Fibonacci retracements, Fibonacci Fan, Fibonacci Arcs, Fibonacci Circles, Fibonacci Spiral, Fibonacci Wedge, Gann Fan and Fibonacci Time Zones use two clicks; Fibonacci Channel and Trend-Based Fib Extension use three; Horizontal line, Horizontal Ray, Vertical line and Cross
lines use one click. A Parallel Channel uses three: two baseline points followed
by a width point. Triangle pattern also uses three and draws a closed outline.
Head and Shoulders uses five clicks for the left shoulder, left neckline, head,
right neckline and right shoulder, then draws an open outline and dashed neckline.
Double Top/Bottom uses three clicks for the first extremum, neckline and second
extremum; the chart labels the pattern according to which side of the neckline
contains both extrema and extends the dashed neckline to the right plot edge.
Elliott Impulse Wave uses six chronologically ordered clicks for pivots 0–5,
connecting each pivot and showing its wave number. Out-of-order anchors do not
commit a drawing.
Elliott Correction Wave uses four chronologically ordered clicks for the
correction origin and waves A, B and C, connecting and labeling each pivot.
Andrews' Pitchfork uses three clicks: an origin and two boundary pivots. It draws
a median ray through the pivots' midpoint and two parallel boundary rays.
A vertical line spans the price plot at its UTC time as the
chart pans, zooms or changes price scale. A Cross line adds a full-width price
guide and a full-height time guide at the selected point. Extended lines pass
through two anchors and continue to both visible plot edges; Rays extend to the
right from their first anchor. A Horizontal Ray starts at its anchor and extends
to the right plot edge; Horizontal line spans the full price plot. A Parallel
Channel draws a centerline and two offset boundaries. Create a rectangle or
ellipse by dragging between opposite corners. Escape cancels an unfinished
preview. Use Cursor to select an object, drag its handles to edit anchors or drag
its body to move it. Delete removes the current selection.

Arrow line connects two time/price points and points to the second anchor. The
Arrow marker in Icons remains a single-point symbol. Quick Search can activate
Arrow line with `arrow line` or `directional arrow`.

Polyline adds ordered time/price vertices with successive clicks and previews
the next segment from the last vertex to the pointer. Double-click, touch
double-tap or Enter finishes the open path; Escape cancels it. Brush remains a
freehand pointer stroke. Quick Search can activate Polyline with `polyline` or
`path`.

Curve uses three time/price anchors: start, end and control point. The control
point bends the open Bézier path; drag any handle to adjust it. Quick Search can
activate Curve with `curve` or `quadratic curve`.

Double Curve uses four anchors: two shared endpoints and one control point for
each of its open Bézier paths. Drag either control point to shape its curve, or
move an endpoint to update both paths. Quick Search can activate it with
`double curve` or `paired curve`.

Select a line drawing in Object tree and choose **Settings** to change its line
color and width from 0.5 to 8 CSS pixels. These settings are available for Trend
line, Arrow line, Polyline, Curve, Double Curve, Horizontal line/Ray, Vertical
line, Cross line, Extended line and Ray. Changes can be undone and persist in
saved layouts. Choose Solid, Dashed or Dotted to distinguish line paths; older
layouts and new drawings use Solid by default.
In Object tree settings, enable **Use this style for future drawings of this
type** to reuse that style for later drawings from the same tool in the current
chart instance. Per-tool defaults are saved with chart layouts and restored when
the layout is loaded. **Reset default** clears the override for future drawings
only; it does not change existing lines. Older layouts without saved defaults
restore the built-in style.

Horizontal Ray starts at one time/price anchor and extends to the right plot edge.
Use Horizontal line for a level that spans the full price plot.

Fibonacci retracement draws horizontal levels between two time/price anchors.
It starts with common ratios from 0 through 1, and each object can be configured
with up to 24 levels. Select the drawing in Object tree and choose **Settings**
to edit each level's coefficient, visibility, label and color. Log-scale charts
interpolate levels in logarithmic price coordinates.

Fibonacci Fan uses the first anchor as its origin and draws 38.2%, 50% and 61.8%
rays through interpolated prices at the second anchor time. Each ray extends in
the endpoint's time direction and displays its ratio and target price; log-scale
charts use geometric price interpolation.

Fibonacci Arcs uses two anchors to set an origin and trend direction. It draws
forward semicircular arcs with screen-space radii of 38.2%, 50% and 61.8% of the
anchor distance, and labels each arc at its trend-line intersection with the raw
price. The arcs follow the current chart scale and viewport. Quick Search can
activate the tool with `fib arcs`.

Fibonacci Circles uses the first anchor as the circle center and the second to
set the base radius in screen space. Eleven full circles use ratios 23.6%, 38.2%,
50%, 61.8%, 78.6%, 100%, 161.8%, 261.8%, 361.8%, 423.6% and 461.8% of that
radius; each circle is labeled with its ratio and baseline-intersection price.
Radii follow the active chart scale and viewport. Quick Search can activate the
tool with `fib circles`.

Fibonacci Spiral uses the first anchor as its center and the second as the
initial point and orientation. It draws four clockwise turns, increasing its
screen-space radius by the golden ratio on each quarter-turn. The spiral follows
the active chart scale and viewport. Quick Search can activate the tool with
`fib spiral`.

Fibonacci Wedge uses two anchors for its origin and trend direction. Eleven
forward semicircular levels use ratios 23.6%, 38.2%, 50%, 61.8%, 78.6%, 100%,
161.8%, 261.8%, 361.8%, 423.6% and 461.8%. Each arc spans 45 degrees on either
side of the trend direction; straight boundaries frame a translucent wedge.
Levels follow the active chart scale and viewport. Quick Search can activate the
tool with `fib wedge`.

Brush is a freehand Annotation tool. Press and drag across the price plot to
sample a path in UTC/raw-price coordinates; releasing commits the stroke, and
Escape cancels an unfinished path. A click or stroke shorter than 8 CSS pixels
is ignored. Brush samples stay attached to the chart through pan, zoom and price
scale changes. Use Stay in drawing mode to make another stroke without
reselecting Brush; Quick Search can activate it with `brush` or `freehand`.

Callout uses two points: the first marks the chart location and the second sets
the text box's upper-left corner. After the second point, enter non-empty text in
the dialog to create a box connected to its target; Cancel or empty text leaves
no drawing. Edit the text from Object Tree or drag the box, target or whole
Callout. Quick Search can activate it with `callout` or `label leader`.

Highlighter uses the same freehand mouse/touch gesture and 8 CSS-pixel minimum
as Brush, but renders an 8 CSS-pixel translucent stroke at 35% opacity so chart
data remains visible underneath. It follows the active price scale and can be
moved as one object. Use Stay in drawing mode for successive strokes; Quick
Search can activate it with `highlighter` or `highlight`.

Price Label is a one-click Annotation that shows the selected point's current
price-axis value in a compact box linked to a point marker. Its displayed value
follows the active price-scale mode and precision. Drag the box or marker to move
the anchored price; Quick Search can activate it with `price label` or `price tag`.

Price Note uses two points: the first anchors a price and the second positions a
separate label box. The box always shows the formatted anchor price and can
include an optional note. Saving with an empty note creates a price-only note;
Cancel creates nothing. Edit or clear the note from Object Tree, and move either
anchor or the whole Price Note. Quick Search can activate it with `price note`.

Gann Fan uses two anchors: the first sets the origin and the second calibrates
the 1x1 price/time slope by source-bar distance. It projects 1x8, 1x4, 1x3,
1x2, 1x1, 2x1, 3x1, 4x1 and 8x1 rays to the visible right edge, with ratio and
target-price labels. Log-scale charts calculate the slope in log-price space.
Quick Search can activate the tool with `gann`.

Fibonacci Channel uses three anchors: the first two establish the baseline and
the third sets its signed offset. Parallel levels at 0, 23.6%, 38.2%, 50%, 61.8%,
78.6%, 100%, 161.8% and 261.8% extend to the right plot edge and show ratio and
target price. Levels recalculate in the active price scale; log-scale charts use
log-price space. Quick Search can activate the tool with `fib channel`.

Gann Box uses two opposite corners to define a time/price range. Its border and
grid divide both dimensions into eight sections at 0%, 12.5%, 25%, 37.5%, 50%,
62.5%, 75%, 87.5% and 100%. Time levels use source-bar distance; price levels
follow the active scale, including log-price interpolation. Quick Search can
activate the tool with `gann box` or `gann grid`.

Fibonacci Time Zones uses the two anchors' fractional source-bar distance to
place vertical guides at 0, 1, 2, 3, 5, 8, 13, 21, 34, 55 and 89 intervals.
Zones follow the anchor direction and can project into the blank space to the
right of the latest bar.

Trend-Based Fib Extension projects targets from a three-point swing: place the
impulse start, impulse end, then the pullback point. Default levels at 0, 0.618,
1, 1.618 and 2.618 extend right from the pullback and follow the impulse
direction. Log-scale charts project the impulse distance in log-price space.

Magnet mode offers Off, Weak Magnet and Strong Magnet. Weak Magnet snaps an
anchor to a visible bar's nearest open, high, low or close within 8 CSS pixels;
Strong Magnet snaps regardless of pointer distance. The mode applies when
creating or editing anchors, while moving a drawing body keeps its translation.
Magnet mode is saved with each chart layout and restored when that layout is
loaded. Layouts without a saved mode use Off.
Stay in drawing mode is also saved per layout. Loading restores whether a
committed drawing tool should remain active for the next drawing, but returns
the currently selected tool to Cursor. Layouts without this setting use Off.
Lock all prevents edits and Hide all temporarily hides every drawing. Both
global modes are saved with each chart layout and restore independently from
each drawing's own lock/hidden state; older layouts default both modes to off.
Remove all clears all drawings and pending previews as one undoable action; it
is disabled with an explanation when there are no drawing objects. The Object
tree lists drawings in creation order and provides selection, lock, hide and
remove controls.

Anchors store UTC timestamps and raw prices. Drawings remain attached through
pan/zoom, interval, chart style, theme and price scale changes. They belong to
one mounted chart instance and clear when the symbol or data source changes.
Drawings are not saved automatically across remounts; use **Save chart layout**
to preserve them. Trend lines, rays, horizontal lines, rectangles and ellipses
use default colors and widths; Fibonacci levels have per-level colors. Undo and Redo cover
committed drawing changes, with up to 50 steps per chart. One complete drag
counts as one step. Use Cmd/Ctrl+Z to undo; use Cmd+Shift+Z, Ctrl+Shift+Z or
Ctrl+Y to redo. History is cleared when the symbol/data source changes or a
saved layout loads, and it is not stored across remounts.

### Icon markers

Select **Icons** > **Star**, **Flag**, **Circle** or **Arrow**, then click the
price plot to place a marker at that UTC time and raw price. Turn on **Stay in
drawing mode** to place several markers of the selected type. Markers can be
moved, hidden, locked, deleted, undone/redone and preserved in saved chart
layouts.

### Text annotations

Select **Annotation tools** > **Text**, then click the price plot to choose an
anchor. Enter plain text in the editor and save; line breaks are preserved. Use
the Object tree's **Edit text** action to change a note. Text annotations stay
attached to their UTC time and raw price, can be moved, hidden, locked or removed,
and participate in Undo/Redo and saved chart layouts. Cancel or press Escape in
the editor to discard a new note.

### Measure

Select **Measure** in the left toolbar and drag between two points in the price
plot. The pinned range stays attached to its UTC time and raw-price anchors as
the chart pans, zooms or resizes. Its label shows the signed price move,
percentage change, bars crossed and elapsed time; feeds with `minMove` and
`priceScale` metadata also show tick distance. A new drag replaces the current
measurement. Press Escape or choose another tool to clear it. Measurements are
temporary and are not included in drawings, undo history or saved layouts.

### Price range

Select **Prediction and measurement tools** > **Price range**, then drag between
two points in the price plot. The persistent range displays the signed price
change, percentage change, bars crossed and elapsed time. It remains anchored to
its UTC time and raw-price coordinates, can be moved or edited with Cursor, and
is included in Undo/Redo and saved chart layouts. A click or drag narrower than
8 CSS pixels in either direction does not create a range.

### Date and Price Range

Select **Prediction and measurement tools** > **Date and Price Range**, then
drag opposite corners over the price plot. The persistent box reports UTC date
bounds, lower and upper prices, bars crossed and the absolute price span. Use
Cursor to move the box or edit a corner; it participates in Undo/Redo and saved
chart layouts. This displays interval bounds, while Price range reports a signed
price move and Measure remains a temporary overlay.

### Anchored VWAP

Select **Prediction and measurement tools** > **Anchored VWAP**, then click a
bar in the price plot. The drawing snaps to the nearest bar and plots cumulative
HLC3 weighted by volume from that bar through the latest loaded bar. Its label
shows the latest value. Drag the curve to move its anchor to another bar; the
drawing participates in Undo/Redo and saved chart layouts.

### Fixed Range Volume Profile

Select **Prediction and measurement tools** > **Fixed Range Volume Profile**,
then click two different bars in the price plot to choose the inclusive time
range. The persistent drawing shows an OHLCV-estimated volume-at-price profile,
its point of control and a 70% value area. It follows the raw primary bars and
current price scale, and participates in endpoint editing, Undo/Redo and saved
chart layouts. The profile estimates volume uniformly across the price rows
intersected by each bar; it does not reconstruct trade-level volume.

### Long and Short Position

Select **Prediction and measurement tools** > **Long position** or **Short
position**, then drag from the entry price toward the stop level. Long positions
require the stop below entry; short positions require it above entry. The tool
draws separate risk and reward zones and derives a target at a fixed 2:1
risk/reward ratio. Its label reports the risk and target distances and percentages;
it does not estimate account-sized P&L. Drag the entry/stop handles or the body to
adjust the plan. Positions are drawings and are included in Undo/Redo and saved
chart layouts.

### Zoom in

Select **Zoom in** in the left toolbar and drag a rectangle over the price plot
to fit both the time window and price scale to that area. The tool stays active
for repeated selections; choose Cursor or press Escape to leave it. A click or
selection narrower than 8 CSS pixels in either direction does not change the
view. Zoom selections are temporary and do not create drawings or undo steps.

### Price scale

Right-click the price axis or focus the Price scale button and press Shift+F10.
The menu lets you move the axis to either side, invert it, or select a mode.
The bottom bar also switches between regular, percent and logarithmic prices.
Press the active mode again to return to regular prices.
Right-click the time axis to reset the chart view or open Go to date; touch users
can reach the same menu with a long press.

Percent and indexed-to-100 modes use the first visible close as their reference.
For example, a move from 80 to 100 reads as 25% or 125. The legend retains
the original price units of the displayed series. Relative modes require a
positive reference, and a log scale requires positive visible prices. An
invalid selection reverts to regular automatic scaling.

Right-click inside the price or indicator plot to open the chart context menu.
It provides Reset chart view, Export chart data, Add price alert, Add text note,
Object Tree, Settings, Hide all drawings and Remove all drawings. The price axis
keeps its dedicated menu.

Price alerts use the raw main-plot price at the pointer. Choose a crossing-up,
crossing-down or either-direction condition, then manage or remove alerts from
the same context menu. An alert triggers once when a later primary bar close
crosses its threshold and announces the symbol, threshold and direction in the
chart. Alerts are chart-local and in-memory: they clear when the symbol or data
source changes, are not saved in layouts and do not send browser or OS
notifications. Alert creation is unavailable during Bar Replay; replayed bars do
not trigger existing alerts.

Drag the price axis up to zoom in or down to zoom out. Turn off **auto** to
freeze the price range while browsing history. Double-click the axis or turn
**auto** back on to fit visible prices. Switching mode, style, data or interval
also restores automatic scaling. These axis gestures keep the time window.

### Touch and mobile

On touch-enabled screens up to 600 CSS pixels wide, drag with one finger to pan
and pinch with two fingers to zoom around their midpoint. Hold a bar for 500ms
to enter crosshair tracking; tap the chart again to exit. Long-press a price or
time axis to open its menu. A short tap on the time axis shows **Zoom in**,
**Zoom out**, **Scroll left** and **Scroll right** controls.

The mobile legend keeps the symbol, interval, close and change visible by
default. Crosshair tracking reveals OHLC, volume and indicator values. Double-
tap a visible, unlocked drawing and drag vertically to adjust its price while
keeping its time anchors fixed. Touches inside the plot control the chart;
content outside the chart can still scroll normally.

### Quick search

The **Quick search** toolbar button opens a local command palette for implemented
drawing tools, UI settings and chart functions. With focus inside the chart, use
**Ctrl+K** on Windows/Linux or **⌘+K** on macOS; the shortcut is ignored while
editing text. Quick search does not query symbols or market data. Use **Symbol
search** to search the connected datafeed.

### Chart dialogs

With a `datafeed`, **Symbol search** queries its `searchSymbols` method and
switches the chart to the selected result. Without a feed, the dialog explains
that symbol search is unavailable; it does not make network requests.

**Settings** has Symbol, Status line, Scales and Appearance tabs. It shows the
resolved symbol metadata, lets you show or hide OHLC, change and volume in the
legend, and independently shows or hides the volume bars in the main price
plot. Appearance also has independent **Show horizontal grid lines** and
**Show vertical grid lines** options, both enabled by default. It also controls
the **Show last price line** guide and axis tag, price-scale and theme settings.
Hiding the guide leaves the latest price and change in the legend. These
settings are local to the chart instance and last while it remains mounted;
chart layouts preserve price-pane volume, grid visibility and last-price guide
settings. Layouts saved before these visibility options were supported use the
visible defaults.

**Go to** accepts UTC date and time. It positions the nearest candle at or
before the requested time. With a feed it loads earlier history when needed;
for a static `data` array, the requested time must be within the supplied
history. The Object tree manages the current chart's drawings. Indicator studies
are calculated locally; no external formula service is used.

Focus the chart plot and press **←** or **→** in Cursor mode to move the
crosshair by one visible bar without changing the viewport. The movement follows
the crosshair's current price level; the first key starts from the latest
visible bar. Press **Escape** to clear it when no drawing or measurement action
is active. With grid crosshair synchronization enabled, the selected time is
shared with visible sibling charts.

**Replay** enters selection mode; click a candle to choose the historical start.
The chart reveals only bars through that point. Play advances one loaded bar per
second by default; choose `0.25×`, `0.5×`, `1×`, `2×`, `4×` or `8×` from the
Replay speed selector. Changing speed while playing applies to the next step;
Step still reveals exactly one bar and leaves playback paused. Playback stops
at the end of loaded history, and Exit restores the full series and prior view.

All dialogs support Escape, keep keyboard focus within the modal, and return
focus to their trigger when closed.

## Development

```sh
pnpm install
pnpm check
```

`pnpm check` is the quality gate: lint, format check, typecheck, unit tests
with coverage, build, tests against the built package, and package manifest
checks, in that order. CI runs exactly this command on Node 22, 24, and 26.

To see the chart live, run the dev-only playground (it is not part of the
published package):

```sh
pnpm playground
```

Use its **Demo data** selector to switch between the offline 24x7 feed, a
sample New York regular session, and static bars when checking timezone or
session behavior. Append `?scroll-test` to the playground URL to place the
chart in a shorter host with page content below it for checking touch scrolling
outside the plot.

## License

[MIT](./LICENSE)
