# Proposal

## Why

Multi-chart workspaces can compare several instruments, but changing the period in one panel leaves the others on different intervals. Analysts need an option to align visible panels to the same interval while each chart continues to request its own market data.

## What Changes

- Add opt-in `syncInterval` to `TradingChartGrid` (default `false`).
- When a visible chart's interval menu or range tab requests a new interval, apply that interval to the other visible panels without rebroadcast loops.
- Preserve each panel's own datafeed, symbol, chart state and viewport behavior; controlled children use their existing `onIntervalChange` contract.
- `@shiye515/trading-chart`: add one optional grid prop; minor changeset, no manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: synchronize intervals between opt-in grid panels.

## Impact

Affects `TradingChartGrid`, `TradingChart`, panel controller context, Playground and tests. No dependencies.

## Non-Goals

- Synchronizing symbols, visible time ranges, price scales or drawings.
- Syncing hidden panels or copying the source range-tab duration to other charts.
