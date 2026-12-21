# Proposal

## Why

`TradingChart` currently fills a single chart region, so users cannot view multiple instruments or intervals side by side as supported by Advanced Charts layouts.

## What Changes

- Add exported `TradingChartGrid`, a React wrapper for chart children with single, two-column, two-row and four-panel layouts.
- Provide accessible layout buttons, controlled/uncontrolled layout selection, and disable presets that require more child charts than supplied.
- Keep inactive panels mounted while hidden so chart state survives layout switching.
- Public API: export `TradingChartGrid` and its layout type from `@shiye515/trading-chart`; the published manifest and dependencies do not change. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add multi-chart grid layout behavior.

## Impact

Adds a public grid component and styles, with Playground integration and tests. Each child chart remains independent.

## Non-Goals

- Cross-panel symbol, interval or crosshair synchronization.
- Resizable/reorderable panes or saved grid-layout persistence.
