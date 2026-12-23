# Layouts and export

## Saved chart layouts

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

## Chart snapshots

The **Snapshot** toolbar menu offers **Download image** and **Copy image**. Both
export the current main and overlay canvases as a PNG at the chart's rendered
pixel resolution. The image contains canvas-rendered series, axes, indicators,
drawings and crosshair; it excludes toolbar controls, the HTML legend and event
marker buttons. Copy image is disabled when the browser does not support PNG
clipboard writes. Snapshots are handled locally and are not uploaded.

## Chart data export

Choose **Export chart data** from the plot context menu or Quick Search to
download the currently loaded primary OHLCV bars as CSV. Rows are ordered by
time and use ISO 8601 UTC timestamps; the filename includes the symbol and
interval. The export uses the selected interval and session, does not fetch
additional history, and keeps source bars unchanged by Renko, Heikin Ashi or
other chart styles. During Bar Replay, it includes only bars through the replay
cursor.
