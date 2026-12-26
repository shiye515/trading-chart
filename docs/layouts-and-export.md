# Layouts and export

[Open the layouts and export live demo](https://shiye515.github.io/trading-chart/feature.html?feature=layouts-and-export).

This page documents the layout persistence API and the data/image export
behavior. All type signatures shown below are copied from the TypeScript
definitions in the package.

## Saved chart layouts

The **Save** and **Chart layouts** toolbar buttons save, list, load and delete
named chart layouts. The default store uses browser `localStorage` and is
available after the component mounts; server rendering does not access browser
storage. Pass `layoutStorage={null}` to disable layout persistence, or provide a
stable `LayoutStorage` adapter for a host-managed store.

### Storage types

The storage adapter is exported from the package entry point:

| Export               | Kind        | Signature                                           |
| -------------------- | ----------- | --------------------------------------------------- |
| `ChartLayoutSummary` | `interface` | `{ id: string; name: string; updatedAt: number }`   |
| `ChartLayoutRecord`  | `interface` | `extends ChartLayoutSummary` with `content: string` |
| `LayoutStorage`      | `interface` | adapter shown below                                 |

Exact definitions:

```ts
/** Metadata displayed for a saved chart layout. */
interface ChartLayoutSummary {
  /** Stable identifier used to load or delete this layout. */
  id: string
  /** User-visible layout name. */
  name: string
  /** Last save time in UTC milliseconds. */
  updatedAt: number
}

/** Opaque, versioned JSON content for one saved chart layout. */
interface ChartLayoutRecord extends ChartLayoutSummary {
  /** Serialized chart-owned settings; storage adapters should treat it as opaque. */
  content: string
}

/** Asynchronous storage used by the chart's save and layout-management controls. */
interface LayoutStorage {
  /** Return layout metadata for the manager list. */
  list(): Promise<readonly ChartLayoutSummary[]>
  /** Return a saved layout, or null when the id is absent. */
  get(id: string): Promise<ChartLayoutRecord | null>
  /** Store or replace a record using its stable id. */
  save(record: ChartLayoutRecord): Promise<void>
  /** Remove a saved layout by id. */
  delete(id: string): Promise<void>
}
```

The `TradingChart` prop accepting this adapter has type
`layoutStorage?: LayoutStorage | null` on `TradingChartProps`. `null` disables
persistence, `undefined` selects the built-in `localStorage` adapter, and an
adapter value uses the host-managed store.

### What a layout contains

A layout stores the symbol, interval, chart style, theme, price scale, display
timezone, session mode, status-line options, indicators and drawings. The
serialized payload in `ChartLayoutRecord.content` uses schema version `1`
(`LAYOUT_SCHEMA_VERSION = 1`) and contains these fields:

| Field                       | Type                                                                             | Notes                                                                                                                                                                                         |
| --------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion`             | `1`                                                                              | Constant; older payloads are rejected                                                                                                                                                         |
| `symbol`                    | `string`                                                                         | Non-empty                                                                                                                                                                                     |
| `interval`                  | `Interval`                                                                       | One of the built-in interval ids                                                                                                                                                              |
| `chartStyle`                | `ChartStyle`                                                                     | One of the built-in chart style ids                                                                                                                                                           |
| `theme`                     | `'light' \| 'dark'`                                                              | Chart theme id                                                                                                                                                                                |
| `priceScale`                | `{ mode; side; inverted; manualRange }`                                          | `mode` is `'regular' \| 'percent' \| 'indexed100' \| 'log'`, `side` is `'left' \| 'right'`, `inverted` is `boolean`, `manualRange` is `{ min: number; max: number } \| null` with `min < max` |
| `displayTimeZone`           | `string`                                                                         | `'Exchange'`, `'UTC'` or a valid IANA time zone name                                                                                                                                          |
| `sessionMode`               | `'regular' \| 'extended'`                                                        | Trading session filter                                                                                                                                                                        |
| `showOHLC`                  | `boolean`                                                                        | Status line OHLC toggle                                                                                                                                                                       |
| `showChange`                | `boolean`                                                                        | Status line change toggle                                                                                                                                                                     |
| `showVolume`                | `boolean`                                                                        | Volume pane toggle                                                                                                                                                                            |
| `showVolumeOverlay`         | `boolean`                                                                        | Optional; defaults to `true` when absent                                                                                                                                                      |
| `showHorizontalGrid`        | `boolean`                                                                        | Optional; defaults to `true` when absent                                                                                                                                                      |
| `showVerticalGrid`          | `boolean`                                                                        | Optional; defaults to `true` when absent                                                                                                                                                      |
| `showLastPriceLine`         | `boolean`                                                                        | Optional; defaults to `true` when absent                                                                                                                                                      |
| `indicators`                | `{ instanceId: string; definitionId: string; inputs: Record<string, number> }[]` | `instanceId` values must be unique; every input value must be a finite number                                                                                                                 |
| `drawings`                  | Serialized `DrawingObject` list                                                  | Unique `id` per drawing, known `type`, valid `style`, `anchors`, `locked` and `hidden`                                                                                                        |
| `magnetMode`                | `'off' \| 'weak' \| 'strong'`                                                    | Optional; defaults to `'off'`                                                                                                                                                                 |
| `stayInDrawingMode`         | `boolean`                                                                        | Optional; defaults to `false`                                                                                                                                                                 |
| `lockAll`                   | `boolean`                                                                        | Optional; defaults to `false`                                                                                                                                                                 |
| `hideAll`                   | `boolean`                                                                        | Optional; defaults to `false`                                                                                                                                                                 |
| `drawingStyleDefaults`      | `Partial<Record<LineStyleDrawingType, DrawingStyle>>`                            | Optional per-line-type default styles                                                                                                                                                         |
| `comparisonSymbols`         | `string[]`                                                                       | Optional; unique, non-empty symbols; defaults to `[]`                                                                                                                                         |
| `indicatorPaneHeightRatios` | `number[]`                                                                       | Optional; at most 16 ratios, each in the open interval `(0, 1)`                                                                                                                               |

It does **not** contain market bars, Datafeed functions or the visible time
range. Loading a layout uses the current data source and returns to its
latest-data view; an explicit `data` prop remains authoritative. Controlled
`interval`, `chartStyle` and `indicators` values are requested through their
existing change callbacks and remain controlled by the parent.

`ChartLayoutRecord.content` is a versioned opaque JSON string. Custom adapters
should store and return it without modifying it:

```tsx
import {
  TradingChart,
  type ChartLayoutRecord,
  type LayoutStorage,
} from 'trading-chart-pro'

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

### Internal layout helpers

The serialization, parsing and storage helper functions used by the save and
load controls live in the component internals and are **not** part of the
public export map of `trading-chart-pro`. They are listed here for
completeness so custom tooling that reproduces the format matches the chart:

| Function                          | Signature                                                                                                                                | Notes                                                                                                                       |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `createLayoutId`                  | `function createLayoutId(): string`                                                                                                      | Prefers `crypto.randomUUID()`; falls back to `layout-<timestamp36>-<random36>` when Web Crypto is restricted. Browser-only. |
| `serializeLayoutState`            | `function serializeLayoutState(state: LayoutStateInput): string`                                                                         | Validates and serializes chart-owned state to the versioned JSON string stored in `ChartLayoutRecord.content`               |
| `parseLayoutState`                | `function parseLayoutState(content: string): LayoutState`                                                                                | Decodes and validates the opaque content before it is applied to the chart                                                  |
| `createLocalStorageLayoutStorage` | `function createLocalStorageLayoutStorage(storage: Storage): LayoutStorage`                                                              | Built-in adapter with the namespaced key `trading-chart-pro:layouts:v1`                                                     |
| `resolveLayoutStorage`            | `function resolveLayoutStorage(configured: LayoutStorage \| null \| undefined, browserStorage?: Storage \| null): LayoutStorage \| null` | Returns the explicit adapter, the default `localStorage` adapter, or `null` (disabled / server rendering)                   |
| `LayoutStateError`                | `class LayoutStateError extends Error`                                                                                                   | Thrown for invalid chart settings during serialize or parse                                                                 |
| `LayoutStorageError`              | `class LayoutStorageError extends Error`                                                                                                 | Thrown when saved layout records cannot be read, written, parsed or validated                                               |

These functions throw `LayoutStateError` or `LayoutStorageError` with human
readable messages instead of failing silently; the toolbar surfaces those
messages in the layout dialog.

## Chart snapshots

The **Snapshot** toolbar menu offers **Download image** and **Copy image**. Both
export the current main and overlay canvases as a PNG at the chart's rendered
pixel resolution. The image contains canvas-rendered series, axes, indicators,
drawings and crosshair; it excludes toolbar controls, the HTML legend and event
marker buttons. Copy image is disabled when the browser does not support PNG
clipboard writes. Snapshots are handled locally and are not uploaded.

## Chart data export

Choose **Export chart data** from the plot context menu or Quick Search to
download the currently loaded primary OHLCV bars as CSV. The export uses the
selected interval and session, does not fetch additional history, and keeps
source bars unchanged by Renko, Heikin Ashi or other chart styles. During Bar
Replay, it includes only bars through the replay cursor.

### CSV format

The serializer is `function serializeChartDataCsv(bars: readonly Bar[]): string`
(internal). It produces:

- A header line `time,open,high,low,close,volume`.
- One row per valid bar. A bar is valid when `time`, `open`, `high`, `low`,
  `close` and `volume` are finite numbers, `volume >= 0`,
  `high >= max(open, close, low)` and `low <= min(open, close, high)`. Invalid
  bars are skipped.
- Rows sorted by ascending bar time, each with an ISO 8601 UTC timestamp in the
  `time` column.
- Lines joined with `\r\n`; fields containing quotes, commas, or line breaks are
  double-quoted with embedded quotes doubled.
- Returns at least the header even when no bar is valid; the download step
  treats a header-only result as an error.

The filename builder is
`function createChartDataFilename(symbol: string, interval: string, date = new Date()): string`.
It replaces every character outside `[a-z0-9_-]` (case-insensitive) with `_`,
trims leading and trailing underscores, and appends an ISO timestamp with `:`
and `.` replaced by `-`:

```
createChartDataFilename('DE/USD', '1h')
// 'DE_USD_1h_2026-12-24T06-00-00-000Z_data.csv'
```

The download step is
`function downloadChartDataCsv(bars: readonly Bar[], filename: string, environment?: ChartDataDownloadEnvironment): void`
(internal). In the browser it serializes the bars, creates a
`Blob` with MIME type `text/csv;charset=utf-8`, appends a hidden anchor with the
given `download` filename, clicks it, removes the anchor and revokes the object
URL on a deferred tick. It throws a `ChartDataExportError` when browser download
primitives are unavailable, when no valid bars are loaded, or when the download
itself fails. The `ChartDataDownloadEnvironment` parameter type is:

```ts
interface ChartDataDownloadEnvironment {
  document: Document
  createObjectURL: (blob: Blob) => string
  revokeObjectURL: (url: string) => void
  defer: (callback: () => void) => void
}
```

`ChartDataExportError` is
`class ChartDataExportError extends Error` with `name` set to
`'ChartDataExportError'` and an optional `cause`.

None of `serializeChartDataCsv`, `createChartDataFilename`,
`downloadChartDataCsv`, `ChartDataDownloadEnvironment` or
`ChartDataExportError` is exported from the package entry point; they document
the behavior of the built-in menu action. To export data yourself, use the
`Bar[]` you passed to `data` (or received from your Datafeed) with your own CSV
writer, as in this minimal example:

```tsx
function toCsv(
  bars: readonly {
    time: number
    open: number
    high: number
    low: number
    close: number
    volume: number
  }[],
): string {
  const rows = bars.map((bar) =>
    [
      new Date(bar.time).toISOString(),
      bar.open,
      bar.high,
      bar.low,
      bar.close,
      bar.volume,
    ].join(','),
  )
  return ['time,open,high,low,close,volume', ...rows].join('\r\n')
}

function downloadCsv(
  bars: Parameters<typeof toCsv>[0],
  filename: string,
): void {
  const blob = new Blob([toCsv(bars)], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

export function ExportButton({ bars }: { bars: Parameters<typeof toCsv>[0] }) {
  return (
    <button onClick={() => downloadCsv(bars, 'chart-data.csv')}>
      Export CSV
    </button>
  )
}
```
