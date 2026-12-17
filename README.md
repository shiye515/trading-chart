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

In a CommonJS project:

```js
const { TradingChart } = require('@shiye515/trading-chart')
```

### Chart options

All props are optional. The chart injects its styles on mount. Each instance
can switch between light and dark themes without resetting the viewport.

| Prop                       | Type                               | Default or behavior                                                |
| -------------------------- | ---------------------------------- | ------------------------------------------------------------------ |
| `data`                     | `readonly Bar[]`                   | Omit for deterministic synthetic OHLCV data.                       |
| `className`                | `string`                           | Extra classes on the chart group.                                  |
| `theme`                    | `'light'` or `'dark'`              | `'light'`                                                          |
| `symbol`                   | `string`                           | `'DEMO'` in the toolbar and accessible name.                       |
| `symbolDescription`        | `string`                           | `'Demo'` in the legend.                                            |
| `exchange`                 | `string`                           | `'Synthetic'` in the legend.                                       |
| `defaultInterval`          | `Interval`                         | `'1h'` for an uncontrolled chart.                                  |
| `interval`                 | `Interval`                         | Controls the selected interval.                                    |
| `onIntervalChange`         | `(next: Interval) => void`         | Receives a selection from the toolbar, legend or range tabs.       |
| `layoutStorage`            | `LayoutStorage \| null`            | Omit for browser `localStorage`; pass `null` to disable it.        |
| `indicatorTemplateStorage` | `IndicatorTemplateStorage \| null` | Omit for browser `localStorage`; pass `null` to disable templates. |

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

The initial view shows the latest 650 bars, or fewer for short series and
narrow plots. Drag horizontally to browse history, scroll to zoom at the
pointer, and double-click to reset. Replacing `data` also resets the view.
Some toolbar buttons are placeholders with an unavailable tooltip.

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

| Method                                     | Contract                                                                                       |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `onReady()`                                | Resolve with `baseInterval` set to `1m`.                                                       |
| `searchSymbols(query)`                     | Resolve with matching symbols, descriptions, exchanges and types.                              |
| `resolveSymbol(symbol)`                    | Resolve a `SymbolInfo` with timezone, session, priceScale and minMove. Reject unknown symbols. |
| `getBars(info, request)`                   | Resolve with `bars` and `noData` indicating no earlier history.                                |
| `subscribeBars(info, onBar, subscriberId)` | Deliver full one-minute snapshots, replacing the latest minute or appending a later one.       |
| `unsubscribeBars(subscriberId)`            | Release just that subscription.                                                                |

History uses UTC milliseconds, including `from` and excluding `to`. Supply
all available minutes in that range, adding earlier minutes when needed to
reach `countBack`. Use ascending unique minute timestamps and finite OHLCV.
Pages request up to 10,080 minutes. The chart aggregates all 16 intervals
using UTC calendar boundaries and Monday-start weeks. Missing buckets stay
empty. Time and session metadata control display and filtering as described
below. Large timeframes may need many pages, and a short history can yield only
a few candles.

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
datafeed. Compare is disabled when symbol search is unavailable.

### Timezones and trading sessions

Feed charts initially use the resolved symbol's `timezone`; static and offline
charts use UTC. Choose UTC, Exchange or any IANA timezone from the searchable
Timezone control. Axis ticks and crosshair labels use this display zone. Bar
timestamps, UTC aggregation boundaries and the Go To date/time input remain UTC.
At a daylight-saving clock repeat, labels include the UTC offset so the two
local times remain distinguishable.

When a feed supplies a valid non-`24x7` session, the Session control starts in
Regular mode. Its `SymbolInfo.session` accepts `HHmm-HHmm[:days]` segments
separated by semicolons; day codes use `1=Sunday` through `7=Saturday`, and an
omitted mask means every day. For example, `0930-1600:23456` describes a
weekday session. Segments may cross midnight. Regular mode filters source
minutes to that session in the exchange timezone before interval aggregation.
Extended mode shows all minutes returned by the feed, including any available
pre-market or after-hours data. It does not generate missing bars.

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

Heikin Ashi displays synthetic prices in the chart, legend and latest price
label. Each close averages the four source prices. Each open averages the
previous derived open and close, starting with the first source open and
close. Highs and lows include the derived candle body. The calculation uses
the entire history and preserves original timestamps and volumes.

### Indicators

The Indicators toolbar opens the built-in studies and any custom definitions
registered for the chart. Studies can be added more than once, edited or
removed from their legend row. Moving Average (SMA), Exponential Moving
Average (EMA) and Bollinger Bands overlay the price plot. RSI and MACD each
use a synchronized pane with their own value axis.

| Study            | Default inputs             | Output                                                     |
| ---------------- | -------------------------- | ---------------------------------------------------------- |
| `sma`            | Length 9                   | Simple average of close                                    |
| `ema`            | Length 9                   | EMA, seeded by the first complete SMA                      |
| `rsi`            | Length 14                  | Wilder relative strength index; flat input is 50           |
| `macd`           | Fast 12, slow 26, signal 9 | MACD line, signal line and histogram                       |
| `bollingerBands` | Length 20, deviation 2     | SMA basis and upper/lower bands using population deviation |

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

The left toolbar provides Trend line, Horizontal line, Ray, Rectangle and
Fibonacci retracement tools. Annotation tools currently provides Text; Icons
provides Star, Flag, Circle and Arrow markers. Choose line types from the Trend
line menu and Rectangle from Geometric shapes. Trend lines, rays and Fibonacci
retracements use two clicks; a horizontal line uses one click; create a rectangle
by dragging between opposite corners or by placing two corners. Escape cancels
an unfinished preview. Use Cursor to select an object, drag its handles to edit
anchors or drag its body to move it. Delete removes the current selection.

Fibonacci retracement draws horizontal levels between two time/price anchors.
It starts with common ratios from 0 through 1, and each object can be configured
with up to 24 levels. Select the drawing in Object tree and choose **Settings**
to edit each level's coefficient, visibility, label and color. Log-scale charts
interpolate levels in logarithmic price coordinates.

Magnet mode snaps nearby anchors to the nearest visible bar's open, high, low or
close. Lock all prevents edits, Hide all temporarily hides every drawing, and
Remove all deletes them. The Object tree lists drawings in creation order and
provides selection, lock, hide and remove controls.

Anchors store UTC timestamps and raw prices. Drawings remain attached through
pan/zoom, interval, chart style, theme and price scale changes. They belong to
one mounted chart instance and clear when the symbol or data source changes.
Drawings are not saved automatically across remounts; use **Save chart layout**
to preserve them. Trend lines, rays, horizontal lines and rectangles use default
colors and widths; Fibonacci levels have per-level colors. Undo and Redo cover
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

Percent and indexed-to-100 modes use the first visible close as their reference.
For example, a move from 80 to 100 reads as 25% or 125. The legend retains
the original price units of the displayed series. Relative modes require a
positive reference, and a log scale requires positive visible prices. An
invalid selection reverts to regular automatic scaling.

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
legend, and change the current price-scale and theme settings. These settings
are local to the chart instance and last while it remains mounted.

**Go to** accepts UTC date and time. It positions the nearest candle at or
before the requested time. With a feed it loads earlier history when needed;
for a static `data` array, the requested time must be within the supplied
history. The Object tree manages the current chart's drawings. Indicator studies
are calculated locally; no external formula service is used.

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
