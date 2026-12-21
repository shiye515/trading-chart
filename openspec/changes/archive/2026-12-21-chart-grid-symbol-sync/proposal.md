# Proposal

## Why

Multi-chart grids support interval and scale synchronization, but users still have to repeat a symbol search in every panel. An opt-in symbol link makes it faster to view one instrument across several intervals while retaining each chart's local configuration.

## What Changes

- Add opt-in `syncSymbol` to `TradingChartGrid` (default `false`).
- Selecting a search result in a visible datafeed-backed panel requests that symbol for other visible datafeed-backed panels.
- Each receiver resolves the symbol through its own datafeed and keeps its own interval, style, indicators and price-scale preferences. Static-data and built-in-only panels are not changed.
- `@shiye515/trading-chart`: add one optional grid prop; minor changeset, no manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: synchronize symbol selection across opted-in grid panels.

## Impact

Affects `TradingChartGrid`, `TradingChart`, panel controller context, Playground and tests. No dependencies.

## Non-Goals

- Synchronizing intervals, time/price scales, chart styles, indicators or drawings.
- Synchronizing external `symbol` prop updates or saved-workspace restores.
