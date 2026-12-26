# Multi-chart grids

[Open the multi-chart grids live demo](https://shiye515.github.io/trading-chart/feature.html?feature=multi-chart).

`TradingChartGrid` arranges independent chart children in one, two-column,
two-row or four-chart layouts. Presets are disabled until enough charts are
provided. Hidden panels stay mounted, so each chart retains its viewport,
drawings and indicators when the layout changes.

## Component and prop reference

`TradingChartGrid` is exported from the package entry point. Its signature is:

```ts
function TradingChartGrid(props: TradingChartGridProps): ReactElement
```

```ts
export type TradingChartGridLayout =
  'single' | 'twoColumns' | 'twoRows' | 'four'

export interface TradingChartGridProps {
  /** Chart elements to arrange in the selected preset. */
  children: ReactNode
  /** Controlled layout preset. */
  layout?: TradingChartGridLayout
  /** Initial uncontrolled preset; defaults to `single`. */
  defaultLayout?: TradingChartGridLayout
  /** Reports layout requests in either controlled or uncontrolled mode. */
  onLayoutChange?: (layout: TradingChartGridLayout) => void
  /** Extra classes merged onto the grid root. */
  className?: string
  /** Sync the hovered bar time across visible chart panels; disabled by default. */
  syncCrosshair?: boolean
  /** Sync interval requests across visible chart panels; disabled by default. */
  syncInterval?: boolean
  /** Sync manual price ranges across visible same-symbol chart panels; disabled by default. */
  syncPriceScale?: boolean
  /** Sync search-selected symbols across visible datafeed-backed panels; disabled by default. */
  syncSymbol?: boolean
  /** Sync pan and wheel time ranges across visible chart panels; disabled by default. */
  syncTimeScale?: boolean
  /** Storage for named layouts that include the grid and each chart panel. */
  gridLayoutStorage?: ChartGridWorkspaceStorage | null
}
```

Prop behavior summary:

| Prop                | Type                                       | Default          | Behavior                                                                                                          |
| ------------------- | ------------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| `children`          | `ReactNode`                                | required         | Each `TradingChart` child becomes one panel; the child count limits which presets are selectable                  |
| `layout`            | `TradingChartGridLayout`                   | — (uncontrolled) | Controlled preset; when set, internal selection only updates the parent via `onLayoutChange`                      |
| `defaultLayout`     | `TradingChartGridLayout`                   | `'single'`       | Initial preset in uncontrolled mode                                                                               |
| `onLayoutChange`    | `(layout: TradingChartGridLayout) => void` | —                | Called with the requested preset on preset clicks and workspace restore, in both controlled and uncontrolled mode |
| `className`         | `string`                                   | —                | Merged onto the root element (root always has class `tc-chart-grid`)                                              |
| `syncCrosshair`     | `boolean`                                  | `false`          | Broadcasts the hovered UTC bar time to visible sibling panels                                                     |
| `syncInterval`      | `boolean`                                  | `false`          | Propagates interval requests to visible sibling panels                                                            |
| `syncPriceScale`    | `boolean`                                  | `false`          | Shares manually dragged price ranges with visible same-symbol panels                                              |
| `syncSymbol`        | `boolean`                                  | `false`          | Propagates search-selected symbols to visible datafeed-backed siblings                                            |
| `syncTimeScale`     | `boolean`                                  | `false`          | Synchronizes pan and wheel time ranges across visible panels                                                      |
| `gridLayoutStorage` | `ChartGridWorkspaceStorage \| null`        | `undefined`      | Workspace persistence; `undefined` uses `localStorage`, `null` disables, an adapter uses the host store           |

Preset requirements and geometry:

| Preset id    | Charts required | Arrangement                        | Adjustable splits                 |
| ------------ | --------------- | ---------------------------------- | --------------------------------- |
| `single`     | 1               | One full-area panel                | none                              |
| `twoColumns` | 2               | Side by side, one column separator | column split                      |
| `twoRows`    | 2               | Stacked, one row separator         | row split                         |
| `four`       | 4               | 2×2, four separators               | two column splits, two row splits |

## Basic usage

```tsx
import { TradingChart, TradingChartGrid } from 'trading-chart-pro'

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
`defaultLayout` for an internally managed selector:

```tsx
import { useState } from 'react'
import {
  TradingChart,
  TradingChartGrid,
  type TradingChartGridLayout,
} from 'trading-chart-pro'

export default function ControlledGrid() {
  const [layout, setLayout] = useState<TradingChartGridLayout>('twoColumns')
  return (
    <div style={{ height: 900 }}>
      <TradingChartGrid layout={layout} onLayoutChange={setLayout}>
        <TradingChart symbol="DEMO" />
        <TradingChart symbol="ACME" />
      </TradingChartGrid>
    </div>
  )
}
```

Grid selection is not stored as part of an individual chart's saved layout.

## Workspace storage

Use Save / Chart grid layouts to persist the preset, split ratios and each
child chart's state as a named workspace. Workspace storage defaults to browser
`localStorage`; pass a `ChartGridWorkspaceStorage` adapter to
`gridLayoutStorage`, or pass `null` to disable it. Workspace restore requires
the same number of `TradingChart` children as the saved workspace.

### Workspace types

Exported from the package entry point:

```ts
/** Metadata for one saved chart grid workspace. */
interface ChartGridWorkspaceSummary {
  id: string
  name: string
  updatedAt: number
}

/** One saved chart grid workspace with opaque versioned content. */
interface ChartGridWorkspaceRecord extends ChartGridWorkspaceSummary {
  content: string
}

/** Asynchronous storage used by the grid's Save and Chart grid layouts controls. */
interface ChartGridWorkspaceStorage {
  list(): Promise<readonly ChartGridWorkspaceSummary[]>
  get(id: string): Promise<ChartGridWorkspaceRecord | null>
  save(record: ChartGridWorkspaceRecord): Promise<void>
  delete(id: string): Promise<void>
}

/** Decoded workspace content stored in ChartGridWorkspaceRecord.content. */
interface ChartGridWorkspaceState {
  schemaVersion: 1
  layout: TradingChartGridLayout
  columnSplit: number
  rowSplit: number
  panels: readonly string[]
}
```

`columnSplit` and `rowSplit` are fractions of the available space and must lie
within `[0.2, 0.8]`; `layout` must be one of the four preset ids; `panels` is a
non-empty array of opaque strings, one serialized panel state per
`TradingChart` child.

### Workspace functions

| Function                                      | Signature                                                                                                                                                                    | Notes                                                                                                                                                 |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createChartGridWorkspaceId`                  | `function createChartGridWorkspaceId(): string`                                                                                                                              | Prefers `crypto.randomUUID()`; falls back to `grid-<timestamp36>-<random36>` when Web Crypto is restricted                                            |
| `createLocalStorageChartGridWorkspaceStorage` | `function createLocalStorageChartGridWorkspaceStorage(storage: Storage): ChartGridWorkspaceStorage`                                                                          | Built-in adapter with the namespaced key `trading-chart-pro:grid-workspaces:v1`; validates records and rejects duplicates                             |
| `resolveChartGridWorkspaceStorage`            | `function resolveChartGridWorkspaceStorage(configured: ChartGridWorkspaceStorage \| null \| undefined, browserStorage?: Storage \| null): ChartGridWorkspaceStorage \| null` | Returns the explicit adapter, the default `localStorage` adapter, or `null` (disabled / server rendering). `TradingChartGrid` calls this after mount. |
| `parseChartGridWorkspaceState`                | `function parseChartGridWorkspaceState(content: string): ChartGridWorkspaceState`                                                                                            | Validates and decodes `ChartGridWorkspaceRecord.content`; internal                                                                                    |
| `ChartGridWorkspaceStorageError`              | `class ChartGridWorkspaceStorageError extends Error`                                                                                                                         | Thrown for invalid records or unreadable storage; internal                                                                                            |

To use a custom `Storage` implementation:

```tsx
import {
  createLocalStorageChartGridWorkspaceStorage,
  TradingChartGrid,
} from 'trading-chart-pro'

const gridLayoutStorage = createLocalStorageChartGridWorkspaceStorage(
  window.localStorage,
)

<TradingChartGrid gridLayoutStorage={gridLayoutStorage}>
  {/* TradingChart children */}
</TradingChartGrid>
```

A minimal custom adapter:

```tsx
import {
  TradingChartGrid,
  type ChartGridWorkspaceRecord,
  type ChartGridWorkspaceStorage,
} from 'trading-chart-pro'

const records = new Map<string, ChartGridWorkspaceRecord>()
const gridLayoutStorage: ChartGridWorkspaceStorage = {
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

export function GridWithAdapter({ charts }: { charts: React.ReactNode }) {
  return (
    <TradingChartGrid gridLayoutStorage={gridLayoutStorage}>
      {charts}
    </TradingChartGrid>
  )
}
```

Workspace save, load and delete errors appear inside the Save / Chart grid
layouts dialogs; a save requires every `TradingChart` panel to have finished
initializing (the buttons stay disabled until then).

## Sync options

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

All sync features broadcast only to visible panels. When one panel is focused
(Focus mode), it is the only receiver, and hidden panels have their pending
crosshair sync cleared.

Enabling all five options together:

```tsx
import { TradingChart, TradingChartGrid } from 'trading-chart-pro'

export default function SyncedGrid() {
  return (
    <div style={{ height: 900 }}>
      <TradingChartGrid
        defaultLayout="four"
        syncCrosshair
        syncInterval
        syncTimeScale
        syncPriceScale
        syncSymbol
      >
        <TradingChart symbol="DEMO" />
        <TradingChart symbol="ACME" />
        <TradingChart symbol="DEMO" />
        <TradingChart symbol="ACME" />
      </TradingChartGrid>
    </div>
  )
}
```

## Panels, splits and focus

When separate indicator panes are visible, drag their horizontal separators or
focus one and press ArrowUp/ArrowDown to resize neighboring panes. Heights are
clamped to preserve a usable price pane and indicator panes, and saved chart
layouts restore the resized proportions.

Drag a separator to resize a split, or focus it and use the matching arrow keys
(ArrowLeft/ArrowRight for column separators, ArrowUp/ArrowDown for row
separators); each side remains between 20% and 80% of the available space.
Separators are `role="separator"` elements with `aria-valuemin={20}`,
`aria-valuemax={80}` and the current percentage as `aria-valuenow`. The
`four` preset exposes two independent column splits and two row splits.

Use a visible panel's Focus control to expand it across the grid, then choose
Restore chart grid to return to the previous preset and split proportions. The
Focus button appears only when the preset is not `single`. Hidden panels remain
mounted with `aria-hidden` and `visibility: hidden`.

## Dialog component

The Save and Chart grid layouts dialogs are rendered internally by
`TradingChartGrid` through a non-exported internal component with this props
shape (documented for completeness; do not import it):

```ts
interface ChartGridWorkspaceDialogsProps {
  saveOpen: boolean
  manageOpen: boolean
  triggerRef: RefObject<HTMLElement | null>
  initialName?: string
  canOverwrite: boolean
  storage: ChartGridWorkspaceStorage | null
  onCloseSave: () => void
  onCloseManage: () => void
  onSave: (name: string, saveAsNew: boolean) => Promise<void>
  onLoad: (record: ChartGridWorkspaceRecord) => Promise<void>
  onDeleted: (id: string) => void
}
```

The save dialog offers **Save** (overwrites the active workspace when one is
active) and **Save as new** (only when a workspace is active). The manage
dialog lists saved workspaces with name and last-updated time and offers Load
and Delete per entry. Errors from the storage adapter surface as messages in
the dialog.

## Panel scope context

The grid wraps each child in an internal React context
(`TradingChartGridPanelContext`) whose value implements
`TradingChartGridPanelScopeValue`:

```ts
interface TradingChartGridPanelController {
  capture(): string
  prepareRestore(content: string): Promise<() => void>
  canSyncSymbol(): boolean
  getSymbol(): string
  setSyncedSymbol(symbol: string): void
  setSyncedCrosshairTime(time: number | null): void
  setSyncedInterval(interval: Interval): void
  setSyncedPriceRange(range: PriceRange): void
  setSyncedTimeRange(range: TimeRange): void
}

interface TradingChartGridPanelScopeValue {
  register(controller: TradingChartGridPanelController): () => void
  publishCrosshairTime(time: number | null): void
  publishInterval(interval: Interval): void
  publishPriceRange(range: PriceRange): void
  publishSymbol(symbol: string): void
  publishTimeRange(range: TimeRange): void
  syncCrosshair: boolean
  syncInterval: boolean
  syncPriceScale: boolean
  syncSymbol: boolean
  syncTimeScale: boolean
}
```

Here `PriceRange` is
`{ min: number; max: number }` and `TimeRange` is `{ from: number; to: number }`
(`Interval` is the chart's interval id union). `TradingChart` consumes this
context internally to join sync broadcasts and workspace capture/restore; you
do not need to provide it unless you build your own grid host, in which case
`TradingChartGridPanelScope` (internal, props:
`TradingChartGridPanelScopeProps` with `index: number`, per-broadcast
callbacks `(index, payload) => void`, the five sync booleans, and
`children: ReactNode`) wraps one panel.

## CommonJS

In a CommonJS project:

```js
const { TradingChart } = require('trading-chart-pro')
```
