# Proposal

## Why

`TradingChart` supports internal pan/zoom and optional grid time synchronization, but a React owner cannot set or observe a panel's visible time window. Add a public visible-range interface for external date controls, persisted application state and linked charts.

## What Changes

- Add `visibleTimeRange` and `onVisibleTimeRangeChange` to `TradingChartProps`.
- A supplied range controls the displayed window; user pan/zoom requests call the callback and the chart waits for the prop to change. A callback without the prop observes locally managed range changes.
- Export the `TimeRange` type through the package root's ESM and CommonJS declarations.
- `@shiye515/trading-chart`: public API change with a minor changeset; no manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: set and observe the visible time range.
- `packaging/npm-package`: export `TimeRange` and declare visible-range props.

## Impact

Affects `TradingChart`, viewport effects, the public type barrel, package type tests, README, Playground and a changeset.

## Non-Goals

- Fetching history that is not already loaded for a requested range.
- Saving visible time ranges in chart layouts or changing grid sync defaults.
