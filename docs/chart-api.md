# Chart API

## Chart options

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
