# Design

## Context

See proposal.md for motivation and spec files for observable behavior. `TradingChart` currently keeps symbol, interval, style, scale, theme override, display timezone, session mode, indicators and drawings across several internal states. `TopToolbar` renders disabled Save chart layout and Chart layouts buttons; there is no storage API. The existing `Dialog` provides focus handling and Escape behavior that layout dialogs can reuse.

The v32 docs describe an Advanced Charts layout as a single chart containing drawings, indicators and chart settings; the visible time range is not saved so loading returns to recent data. They recommend localStorage only for a small, browser-local use case and an adapter for other storage. These are behavior references only: [Saving and loading charts, v32](https://www.tradingview.com/charting-library-docs/v32/saving_loading/) and [API handlers, v32](https://www.tradingview.com/charting-library-docs/v32/saving_loading/save-load-adapter/).

## Goals / Non-Goals

**Goals:** Make manual save/list/load/delete work in the offline Playground by default; allow a host to replace local storage; preserve supported chart configuration without serializing functions or market history; keep failures recoverable.

**Non-Goals:** A server implementation, authentication, autosave, startup auto-restore, multi-chart grids, alert state, templates, screenshots or visible-range restoration.

## Decisions

### Default local storage with a replaceable adapter

`TradingChartProps.layoutStorage` accepts a `LayoutStorage`, `null` or omission. Omission selects a small built-in localStorage adapter; `null` explicitly disables the controls; a supplied adapter owns all reads/writes. The adapter exposes asynchronous `list`, `get`, `save` and `delete` operations. Access to `window.localStorage` happens only in browser effects and operations, never during render or SSR. Storage errors are returned to the dialog as user-visible errors.

Alternative: require every consumer to implement storage. Rejected because the project goal requires an out-of-box offline Playground. A built-in server/REST backend was rejected because the package must not depend on a service and server persistence is deferred.

### Opaque, versioned chart payload

`ChartLayoutRecord` contains `id`, `name`, `updatedAt` and an opaque JSON `content` string; `ChartLayoutSummary` contains list metadata only. The payload carries a schema version and chart-owned state: symbol, interval, style/theme, price scale, timezone/session selection, status-line visibility, indicator configurations and drawings. It excludes bars, Datafeed functions, transient gestures and visible time range. Keeping the serialized payload opaque avoids binding storage adapters to internal drawing/scale structures and leaves room for migrations.

Alternative: export every internal state type as the storage contract. Rejected because each internal state refactor would become a public type change. The adapter only needs to store and return the versioned payload.

### Explicit save and manual load

Save opens a name dialog. Saving a currently loaded record overwrites it; Save as new generates another record. Chart layouts opens the saved list with load and delete actions. Nothing is restored automatically on startup and ordinary chart changes are not saved until the user presses Save.

Alternative: autosave after every interaction or restore the last item automatically. Rejected because it can overwrite a useful state unexpectedly and makes the initial demo dependent on prior browser state.

### Restore without restoring history

Validate the record version and payload before changing chart state. Resolve the stored symbol with the currently supplied Datafeed before applying a feed-backed layout, then pass that resolved `SymbolInfo` and the already-resolved `onReady()` configuration into the next `useDatafeed` session so the preflight is not repeated. A load generation token rejects stale asynchronous completions. If decoding or symbol resolution fails, keep the current chart state and report the error. Keep the current Datafeed and any explicit `data` prop; never serialize source functions or bar arrays. After a successful load, restore the default latest-data viewport rather than the saved time window. For controlled interval/style/indicator props, invoke the existing callbacks and let the supplied props remain authoritative until updated; restore the remaining uncontrolled state.

### Accessible dialogs and empty/error states

Use the shared `Dialog` for Save and Chart layouts so focus return, Escape and outside interaction match existing dialogs. The manager lists layouts by metadata and renders distinct empty, loading and error states. Avoid `window.prompt` because it is not keyboard-consistent with the rest of the shell.

## Risks / Trade-offs

- [localStorage quota or browser policy failure] → catch adapter errors, leave the chart untouched, show a retryable message, and permit a host adapter.
- [stored payload from a newer version] → validate the version before applying anything and report unsupported data instead of partially restoring.
- [stored symbol no longer resolves] → resolve before committing state and preserve the current chart on rejection.
- [controlled props do not accept restored values] → call their existing callbacks and keep their current values authoritative until the parent updates them.

## Migration Plan

No migration is required for existing consumers. Existing disabled toolbar buttons become available when browser storage or a custom adapter is available. No runtime dependency or package-manifest change is planned; the additive public types and prop ship with a minor changeset.
