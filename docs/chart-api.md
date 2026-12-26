# Chart API

[Open the Chart API live demo](https://shiye515.github.io/trading-chart/feature.html?feature=chart-api).

## `<TradingChart />` props

All props are optional. The chart injects its styles on mount. Each instance
can switch between light and dark themes without resetting the viewport.

| Prop                           | Type                                               | Default or behavior                                                          |
| ------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------- |
| `data`                         | `readonly Bar[]`                                   | Omit for deterministic synthetic OHLCV data.                                 |
| `datafeed`                     | `Datafeed`                                         | Optional live minute source; explicit `data` (including `[]`) wins.          |
| `className`                    | `string`                                           | Extra classes on the chart group.                                            |
| `theme`                        | `ChartThemeId` (`'light' \| 'dark'`)               | `'light'`                                                                    |
| `watermark`                    | `string`                                           | Optional low-contrast text centered over the price plot.                     |
| `pricePrecision`               | `number`                                           | Optional 0–10 decimal places for displayed primary prices.                   |
| `chartStyle`                   | `ChartStyle`                                       | Controls the price series style.                                             |
| `defaultChartStyle`            | `ChartStyle`                                       | `'candles'` for an uncontrolled chart.                                       |
| `onChartStyleChange`           | `(style: ChartStyle) => void`                      | Reports a style selection in either mode.                                    |
| `kagiReversalPercent`          | `number`                                           | `1`; Kagi reversal percentage, valid from 0.1 to 50.                         |
| `pointAndFigureBoxSizePercent` | `number`                                           | `1`; fixed Point & Figure box size as a percent of the first valid close.    |
| `pointAndFigureReversalBoxes`  | `number`                                           | `3`; integer 2–10 boxes required to reverse an X/O column.                   |
| `rangeBarSizePercent`          | `number`                                           | `1`; fixed Range bar span as a percent of the first valid close.             |
| `symbol`                       | `string`                                           | `'DEMO'` in the toolbar and accessible name.                                 |
| `onSymbolChange`               | `(symbol: string) => void`                         | Reports symbol requests; together with `symbol` makes selection controlled.  |
| `symbolDescription`            | `string`                                           | `'Demo'` in the legend.                                                      |
| `exchange`                     | `string`                                           | `'Synthetic'` in the legend.                                                 |
| `defaultInterval`              | `Interval`                                         | `'1h'` for an uncontrolled chart.                                            |
| `defaultVisibleBars`           | `number`                                           | `650`; integer 1–6,000 for default/reset view and initial Datafeed history.  |
| `interval`                     | `Interval`                                         | Controls the selected interval.                                              |
| `onIntervalChange`             | `(interval: Interval) => void`                     | Receives a selection from the toolbar, legend or range tabs.                 |
| `visibleTimeRange`             | `TimeRange`                                        | Controls the visible UTC millisecond range when supplied.                    |
| `onVisibleTimeRangeChange`     | `(range: TimeRange) => void`                       | Receives pan/zoom requests or observes local range changes.                  |
| `onCrosshairMove`              | `(event: CrosshairMoveEvent \| null) => void`      | Reports the local or synchronized crosshair.                                 |
| `crosshairColor`               | `string`                                           | Crosshair stroke color; defaults to the current theme.                       |
| `crosshairLineStyle`           | `'solid' \| 'dashed' \| 'dotted'`                  | Crosshair stroke style; `'dashed'` by default.                               |
| `onBarClick`                   | `(event: BarClickEvent) => void`                   | Reports a completed Cursor-mode bar click or tap.                            |
| `onPriceAlert`                 | `(event: PriceAlertEvent) => void`                 | Reports each one-shot local price-alert crossing.                            |
| `indicators`                   | `readonly IndicatorConfig[]`                       | Controlled active indicator instances.                                       |
| `defaultIndicators`            | `readonly IndicatorConfig[]`                       | Initial indicator instances in uncontrolled mode.                            |
| `onIndicatorsChange`           | `(indicators: readonly IndicatorConfig[]) => void` | Reports proposed indicator additions, changes and removals.                  |
| `indicatorDefinitions`         | `readonly IndicatorDefinition[]`                   | Custom synchronous indicator definitions; built-ins are included by default. |
| `layoutStorage`                | `LayoutStorage \| null`                            | Omit for browser `localStorage`; pass `null` to disable it.                  |
| `indicatorTemplateStorage`     | `IndicatorTemplateStorage \| null`                 | Omit for browser `localStorage`; pass `null` to disable templates.           |

Invalid or fractional `defaultVisibleBars` values fall back to 650. An explicit
`visibleTimeRange` controls the viewport when supplied.

When `pricePrecision` is omitted and a Datafeed resolves symbol tick metadata,
raw-price labels use the decimal places required by `minMove / priceScale`.
Percent and indexed-to-100 axis labels keep their scale-based precision. Static
data or feeds without usable tick metadata retain automatic tick-step
formatting; an explicit `pricePrecision` always takes precedence.

Crosshair color and line style affect local and synchronized guide strokes;
they do not change crosshair labels or callback values.

## Core data types

### `Bar`

One OHLCV candle. Bars must be strictly ascending in time.

```ts
interface Bar {
  time: number // bar open time in milliseconds (UTC)
  open: number
  high: number
  low: number
  close: number
  volume: number
}
```

### `TimeRange`

```ts
interface TimeRange {
  from: number // UTC milliseconds
  to: number // UTC milliseconds
}
```

### `ChartStyle`

Union of supported series styles:

```ts
type ChartStyle =
  | 'bars'
  | 'candles'
  | 'hollowCandles'
  | 'hlcBars'
  | 'line'
  | 'lineWithMarkers'
  | 'stepLine'
  | 'area'
  | 'hlcArea'
  | 'baseline'
  | 'columns'
  | 'highLow'
  | 'heikinAshi'
  | 'lineBreak'
  | 'renko'
  | 'kagi'
  | 'pointAndFigure'
  | 'range'
```

Minimal demo for style control:

```tsx
import { useState } from 'react'
import { TradingChart, type ChartStyle } from 'trading-chart-pro'

function StyleChart() {
  const [style, setStyle] = useState<ChartStyle>('candles')
  return <TradingChart chartStyle={style} onChartStyleChange={setStyle} />
}
```

## Intervals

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

Minimal demo for controlled intervals:

```tsx
import { useState } from 'react'
import { TradingChart, type Interval } from 'trading-chart-pro'

function IntervalChart() {
  const [interval, setInterval] = useState<Interval>('1h')
  return <TradingChart interval={interval} onIntervalChange={setInterval} />
}
```

## Visible time range

`TimeRange` contains UTC millisecond `from` and `to` values. When
`visibleTimeRange` is supplied, pan, zoom and grid-sync requests are reported
through `onVisibleTimeRangeChange`; the chart keeps the prop range until the
parent updates it. With only the callback, the chart stays locally interactive
and reports the resulting range. Requested ranges must map to loaded bars; the
chart does not fetch history for this prop.

Minimal demo:

```tsx
import { useState } from 'react'
import { TradingChart, type TimeRange } from 'trading-chart-pro'

function ControlledViewport() {
  const [range, setRange] = useState<TimeRange | undefined>(undefined)
  return (
    <TradingChart
      visibleTimeRange={range}
      onVisibleTimeRangeChange={setRange}
    />
  )
}
```

## Events

### `CrosshairMoveEvent`

`onCrosshairMove` reports a `CrosshairMoveEvent` with UTC millisecond `time`,
the raw primary `bar`, and the original `price`. The price is `null` over an
indicator pane or a vertical-only synchronized crosshair; the callback receives
`null` when the crosshair clears.

```ts
interface CrosshairMoveEvent {
  time: number // UTC milliseconds of the bar under the crosshair
  bar: Bar // raw bar at that time
  price: number | null // null over indicator panes or vertical-only guides
}
```

A simple state binding looks like this:

```tsx
import { useState } from 'react'
import { TradingChart, type CrosshairMoveEvent } from 'trading-chart-pro'

function QuoteChart() {
  const [crosshair, setCrosshair] = useState<CrosshairMoveEvent | null>(null)
  return <TradingChart onCrosshairMove={setCrosshair} />
}
```

### `BarClickEvent`

`onBarClick` reports a completed primary click or tap in Cursor mode. It is an
alias of `CrosshairMoveEvent` (`type BarClickEvent = CrosshairMoveEvent`) and
contains the raw bar, UTC time and original price. It does not fire for drags,
axes, drawing interactions or Bar Replay start selection; an indicator-pane
click reports `price: null`.

```tsx
import { useState } from 'react'
import { TradingChart, type BarClickEvent } from 'trading-chart-pro'

function BarInspector() {
  const [selected, setSelected] = useState<BarClickEvent | null>(null)
  return <TradingChart onBarClick={setSelected} />
}
```

### `PriceAlertEvent`

`onPriceAlert` is called once when a local alert crosses after creation. Its
`PriceAlertEvent` contains the alert id, symbol, threshold, direction, UTC bar
time and raw triggering bar. For example, a host can forward the event to its
own notification system:

```ts
interface PriceAlertEvent {
  alertId: string // id of the alert that fired
  symbol: string // ticker the alert was set on
  price: number // threshold that was crossed
  direction: 'up' | 'down' | 'either' // crossing direction of the alert
  time: number // UTC milliseconds of the triggering bar
  bar: Bar // raw triggering bar
}
```

```tsx
import { TradingChart, type PriceAlertEvent } from 'trading-chart-pro'

function QuoteChart() {
  const handlePriceAlert = (event: PriceAlertEvent) => {
    console.info(`${event.symbol} crossed ${event.price}`, event.bar)
  }
  return <TradingChart onPriceAlert={handlePriceAlert} />
}
```

## View behavior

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
