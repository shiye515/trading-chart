# Proposal

## Why

`TradingChartGrid` can switch presets and resize splits, but it cannot temporarily give one chart the full grid area for closer inspection while preserving the current arrangement.

## What Changes

- Add an accessible per-panel control to focus one chart across the grid pane area and restore the previous preset and split sizes.
- Keep all child charts mounted while a panel is focused, preserving each chart's state.
- `@shiye515/trading-chart`: modify the behavior of the public `TradingChartGrid`; no new props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add focus and restore behavior for grid panels.

## Impact

Affects `TradingChartGrid`, grid styles, Playground, tests and README. No new dependencies.

## Non-Goals

- Changing the selected grid preset while a panel is focused.
- Persisting focused-panel state or split ratios.
- Cross-panel synchronization of symbols, intervals, crosshairs or drawings.
