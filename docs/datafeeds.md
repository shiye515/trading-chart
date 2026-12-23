# Datafeeds and symbols

## Minute datafeeds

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
