# Proposal

## Why

After browsing older history, users currently have to double-click or choose Reset chart view to return to the newest loaded bars, which also discards their zoom level. Add a focused return-to-latest action that preserves the current price and horizontal scale settings.

## What Changes

- Show an accessible **Go to latest bar** action when the newest loaded bar is outside the visible window; hide it when the newest bar is visible or Bar Replay is active.
- On activation, align the newest loaded bar at the right edge while preserving bar spacing and price-scale settings, and clear the active range highlight and crosshair.
- When enabled, `syncTimeScale` SHALL broadcast the resulting range. A controlled `visibleTimeRange` SHALL report a change request and continue to control the displayed window.
- `@shiye515/trading-chart`: minor UI changeset; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: return a historical viewport to the latest loaded bar without resetting zoom.

## Impact

Affects viewport status, the bottom toolbar, `TradingChart` time-range synchronization, tests, README and a changeset.

## Non-Goals

- Fetching unloaded future history or changing the selected interval.
- Resetting the price scale or changing chart-layout persistence.
