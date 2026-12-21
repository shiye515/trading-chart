# Design

## Context

See the proposal and the component spec delta. `TradingChart` keeps aggregated/filtered primary bars in `bars`, derives `replayBars` as the active replay prefix, and applies chart-style transforms only to `displayBars`. Snapshot downloads already use an injected browser-download environment.

## Goals / Non-Goals

**Goals:**

- Export the currently available primary source bars without altering viewport, indicators or other chart state.
- Offer the action from both the plot menu and Quick Search, with clear disabled/unavailable behavior when no bars exist.
- Keep CSV serialization and browser download behavior independently testable.

**Non-Goals:**

- Exporting future history, indicator outputs, comparison data or drawing objects.
- Exporting only visible bars, or changing `Datafeed` methods.

## Decisions

1. **Export `replayBars`.** It already represents the primary loaded bars after interval aggregation and session filtering, and it naturally ends at the replay cursor. Exporting `displayBars` was rejected because Renko/Heikin Ashi/Line Break are derived visual forms rather than the source OHLCV contract.

2. **Use a pure CSV serializer and a small injectable download helper.** Serialize a fixed header and ISO UTC times, sort valid rows chronologically, and sanitize symbol/interval for the filename. A dedicated helper keeps CSV failures distinct from PNG snapshot failures; reusing `downloadSnapshotBlob` was rejected because its error and naming contract is image-specific.

3. **Wire both command entry points to one callback.** Quick Search availability derives from `replayBars.length`; the context-menu item uses the same availability. Both call one export callback and report success/error through the chart's existing accessible status feedback.

## Risks / Trade-offs

- [Risk] A malformed static bar may not be exportable. → Skip rows with non-finite/invalid OHLCV values; retain valid rows and preserve chronological order.
- [Trade-off] The CSV contains loaded history only, not history fetched on demand. → Keep export side-effect-free with respect to feeds and document that scope.

## Migration Plan

Implement serializer/download helper and unit tests, wire the context menu and Quick Search with UI tests, update README and a minor changeset, download a file in the existing Playground, then run `pnpm check` and strict spec validation. Browser download behavior has not yet been verified.
