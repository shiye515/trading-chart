# Multi-chart grids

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
