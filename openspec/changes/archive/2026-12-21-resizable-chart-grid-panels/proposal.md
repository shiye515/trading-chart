# Proposal

## Why

`TradingChartGrid` now offers multi-panel presets, but each split is fixed at equal size. Users need to resize panes to emphasize one chart while keeping the others visible.

## What Changes

- Add draggable vertical/horizontal separators for two-column, two-row and four-panel layouts.
- Support keyboard resizing with arrow keys and accessible separator values; keep each panel between 20% and 80% of its split dimension.
- Preserve split ratios while switching presets and retain hidden chart instances.
- `@shiye515/trading-chart`: change the behavior of the public `TradingChartGrid`; no manifest or type signature changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add resizable chart-grid panel behavior.

## Impact

Affects `TradingChartGrid`, chart-grid styles, Playground acceptance and tests. No new dependencies.

## Non-Goals

- Saving panel ratios in chart layouts.
- Drag-reordering charts or synchronizing chart state.
