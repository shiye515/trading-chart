# Proposal

## Why

Grid panels can synchronize intervals and crosshair time, but horizontal panning and zooming still leave each chart on a different time window. Comparing instruments is easier when visible panels share the same UTC time range while retaining independent price scales.

## What Changes

- Add opt-in `syncTimeScale` to `TradingChartGrid` (default `false`).
- When a user pans or wheel-zooms the time axis in normal cursor mode, propagate the source panel's visible UTC time range to other visible panels.
- Receivers map that range through their own bars and viewport; if their data cannot cover the range, they keep their current view.
- `@shiye515/trading-chart`: add one optional `TradingChartGrid` prop; minor changeset, no manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: synchronize visible time ranges across opted-in grid panels.

## Impact

Affects `TradingChartGrid`, `TradingChart`, the panel controller context, Playground and tests. No dependencies.

## Non-Goals

- Synchronizing price scales, intervals, range-tab duration, replay or drawing interactions.
- Syncing hidden panels or touch gestures.
