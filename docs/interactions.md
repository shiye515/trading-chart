# Chart interactions

[Open the chart interactions live demo](https://shiye515.github.io/trading-chart/feature.html?feature=interactions).

## Zoom in

Select **Zoom in** in the left toolbar and drag a rectangle over the price plot
to fit both the time window and price scale to that area. The tool stays active
for repeated selections; choose Cursor or press Escape to leave it. A click or
selection narrower than 8 CSS pixels in either direction does not change the
view. Zoom selections are temporary and do not create drawings or undo steps.

## Price scale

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

Every crossing is reported through the `onPriceAlert` prop. Its callback
signature is `(event: PriceAlertEvent) => void` with:

| Field       | Type                         | Description                             |
| ----------- | ---------------------------- | --------------------------------------- |
| `alertId`   | `string`                     | Id of the alert that fired.             |
| `symbol`    | `string`                     | Ticker the alert was set on.            |
| `price`     | `number`                     | Threshold that was crossed.             |
| `direction` | `'up' \| 'down' \| 'either'` | Crossing direction of the alert.        |
| `time`      | `number`                     | UTC milliseconds of the triggering bar. |
| `bar`       | `Bar`                        | Raw triggering bar.                     |

Minimal demo:

```tsx
import { TradingChart, type PriceAlertEvent } from 'trading-chart-pro'

function QuoteChart() {
  const handlePriceAlert = (event: PriceAlertEvent): void => {
    console.info(
      `${event.symbol} crossed ${event.price} ${event.direction}`,
      event.bar,
    )
  }
  return <TradingChart onPriceAlert={handlePriceAlert} />
}
```

Drag the price axis up to zoom in or down to zoom out. Turn off **auto** to
freeze the price range while browsing history. Double-click the axis or turn
**auto** back on to fit visible prices. Switching mode, style, data or interval
also restores automatic scaling. These axis gestures keep the time window.

## Touch and mobile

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

## Quick search

The **Quick search** toolbar button opens a local command palette for implemented
drawing tools, UI settings and chart functions. With focus inside the chart, use
**Ctrl+K** on Windows/Linux or **⌘+K** on macOS; the shortcut is ignored while
editing text. Quick search does not query symbols or market data. Use **Symbol
search** to search the connected datafeed.

## Chart dialogs

With a `datafeed`, **Symbol search** queries its `searchSymbols` method and
switches the chart to the selected result. Without a feed, the dialog explains
that symbol search is unavailable; it does not make network requests.

The `searchSymbols` method your datafeed implements has the signature
`searchSymbols(query: string): Promise<readonly SymbolSearchResult[]>`, where
`SymbolSearchResult` is `{ symbol: string; description: string; exchange: string; type: string }`.
Return a matching array (or an empty array when nothing matches) and the dialog
switches the chart to the selected result after `resolveSymbol(symbol: string):
Promise<SymbolInfo>` resolves.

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
