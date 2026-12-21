# Proposal

## Why

Multi-chart workspaces now align time windows, but panels for the same instrument can still show different price ranges after a vertical price-axis drag. A shared manual range makes same-symbol comparisons easier while allowing unrelated instruments to retain their own scales.

## What Changes

- Add opt-in `syncPriceScale` to `TradingChartGrid` (default `false`).
- Dragging a visible chart's price axis in normal cursor mode propagates its manual raw-price range to visible siblings with the same symbol.
- Receivers retain their own price-axis mode, side and inversion; incompatible ranges for a log axis are ignored. Different symbols, hidden panels and auto-scale toggles are not synchronized.
- `@shiye515/trading-chart`: add one optional grid prop; minor changeset, no manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: synchronize manual price ranges for same-symbol grid panels.

## Impact

Affects `TradingChartGrid`, `TradingChart`, panel controller context, Playground and tests. No dependencies.

## Non-Goals

- Synchronizing price-axis mode, side, inversion, automatic scaling or viewport.
- Propagating a price range to a panel for a different symbol.
