# Chart configuration

[Open the chart configuration live demo](https://shiye515.github.io/trading-chart/feature.html?feature=chart-configuration).

## Timezones and trading sessions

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

## Event marks

Datafeeds may opt in to bar marks and time-scale marks independently from
`onReady()`:

```ts
return {
  baseInterval: '1m',
  supportsMarks: true,
  supportsTimescaleMarks: true,
}
```

Implement the corresponding optional `getMarks` and `getTimescaleMarks`
methods with these exact signatures:

```ts
getMarks?(
  info: SymbolInfo,
  request: MarkRequest,
): Promise<readonly ChartMark[]>

getTimescaleMarks?(
  info: SymbolInfo,
  request: MarkRequest,
): Promise<readonly TimescaleMark[]>
```

`MarkRequest` parameters:

| Field      | Type       | Description                                       |
| ---------- | ---------- | ------------------------------------------------- |
| `from`     | `number`   | Inclusive start in UTC milliseconds.              |
| `to`       | `number`   | Exclusive end in UTC milliseconds.                |
| `interval` | `Interval` | Current chart interval used to align bar markers. |

`ChartMark` (returned by `getMarks`, one marker per bar open):

| Field   | Type                | Description                                                                                                             |
| ------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `id`    | `string`            | Stable identifier unique within the range.                                                                              |
| `time`  | `number`            | Bar open timestamp in UTC milliseconds; must match an open time in `request.interval`. Up to ten marks can share a bar. |
| `label` | `string`            | One or two characters displayed inside the marker.                                                                      |
| `color` | `string`            | CSS color used for the marker fill.                                                                                     |
| `text`  | `readonly string[]` | Plain text lines shown in event details.                                                                                |

`TimescaleMark` (returned by `getTimescaleMarks`, anchored anywhere on the
time axis):

| Field     | Type                                              | Description                                                                    |
| --------- | ------------------------------------------------- | ------------------------------------------------------------------------------ |
| `id`      | `string`                                          | Stable identifier unique within the range.                                     |
| `time`    | `number`                                          | Event timestamp in UTC milliseconds; may be any time inside the visible range. |
| `label`   | `string`                                          | One or two characters displayed inside the marker.                             |
| `color`   | `string`                                          | CSS color used for the marker.                                                 |
| `shape`   | `'circle' \| 'square' \| 'diamond' \| 'triangle'` | Geometric marker style.                                                        |
| `tooltip` | `readonly string[]`                               | Plain text lines shown in event details.                                       |

The return value of both methods is `Promise<readonly ChartMark[]>` and
`Promise<readonly TimescaleMark[]>` respectively; resolve with an empty array
when there are no events in the range.

Minimal demo:

```ts
import type {
  ChartMark,
  SymbolInfo,
  MarkRequest,
  TimescaleMark,
} from 'trading-chart-pro'

const datafeed = {
  // ...onReady, searchSymbols, resolveSymbol, getBars, subscribeBars, unsubscribeBars
  async getMarks(
    info: SymbolInfo,
    request: MarkRequest,
  ): Promise<readonly ChartMark[]> {
    return earnings
      .filter((event) => event.time >= request.from && event.time < request.to)
      .map((event) => ({
        id: event.id,
        time: event.time,
        label: 'E',
        color: '#2962ff',
        text: [event.summary],
      }))
  },
  async getTimescaleMarks(
    info: SymbolInfo,
    request: MarkRequest,
  ): Promise<readonly TimescaleMark[]> {
    return dividends
      .filter((event) => event.time >= request.from && event.time < request.to)
      .map((event) => ({
        id: event.id,
        time: event.time,
        label: 'D',
        color: '#26a69a',
        shape: 'circle' as const,
        tooltip: [`$${event.amount.toFixed(2)} per share`],
      }))
  },
}
```

The chart requests only the mark types enabled by the flags, updates them when
the visible range, symbol or interval changes, and ignores stale responses.
Theme, style, price-scale and timezone changes reuse the loaded marks. Feeds
that do not opt in, and static `data`, show no markers and trigger no mark
requests.

## Price series styles

The toolbar style menu works with both external and synthetic bars. Use
`defaultChartStyle` for an initial selection. To control the selection,
pass `chartStyle` and update it in `onChartStyleChange`. Changing the style
keeps the time window and active range.

```tsx
import { useState } from 'react'
import { TradingChart, type ChartStyle } from 'trading-chart-pro'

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
