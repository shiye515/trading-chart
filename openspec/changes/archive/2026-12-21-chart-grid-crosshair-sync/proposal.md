# Proposal

## Why

Multi-chart workspaces restore several independent charts, but hovering one panel gives no shared time reference. Analysts comparing instruments need to align the same market time across visible panels without forcing their price scales or viewports to match.

## What Changes

- Add opt-in `syncCrosshair` to `TradingChartGrid` (default `false`).
- When enabled, broadcast the source panel's hovered UTC bar time to other visible panels. Each receiving chart snaps to its nearest visible bar, draws a vertical line and updates its local legend; it does not draw a foreign price line or change viewport.
- Clear synchronized markers when the source pointer leaves its chart or moves outside the normal cursor plot.
- `@shiye515/trading-chart`: add one optional `TradingChartGrid` prop; minor changeset, no manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: synchronize crosshair time between opt-in grid panels.

## Impact

Affects `TradingChartGrid`, `TradingChart`, crosshair rendering, Playground and tests. No dependencies.

## Non-Goals

- Synchronizing prices, cross-panel viewport/panning, replay or drawings.
- Syncing hidden panels or touch tracking gestures.
