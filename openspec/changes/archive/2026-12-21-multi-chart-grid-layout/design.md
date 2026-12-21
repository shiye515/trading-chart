# Design

## Context

See proposal and multi-chart grid delta. `TradingChart` owns its datafeed, viewport, drawings, indicators and saved-layout behavior within one root element sized by its parent.

## Goals / Non-Goals

**Goals:**

- Add a public wrapper that arranges existing chart children without changing their APIs.
- Support accessible controlled/uncontrolled preset selection.
- Keep child instances mounted when hidden so chart-local state survives layout changes.

**Non-Goals:**

- Linking symbols, intervals, crosshairs or drawings between charts.
- Persisting the grid preset or adding draggable pane dividers.

## Decisions

1. **Use a composition wrapper.** `TradingChartGrid` accepts React children and leaves each chart responsible for its own data and controls. This is more flexible than embedding a second chart model into `TradingChart`.

2. **Map stable presets to CSS grid geometry.** Single uses one cell, two-column and two-row presets use two cells, and four uses a 2×2 grid. Preset buttons are disabled when the child count is insufficient.

3. **Keep hidden children mounted.** Hide excess children visually and from assistive technology without unmounting them; this preserves chart state and active datafeed subscriptions.

4. **Keep grid selection separate from saved chart layouts.** The wrapper exposes `layout`, `defaultLayout` and `onLayoutChange`; each child keeps its existing layout storage behavior.

## Risks / Trade-offs

- [Risk] Hidden child charts remain mounted and may continue datafeed subscriptions. → Limit grids to supplied children and document that each remains an independent live chart.
- [Trade-off] Grid layout state is not saved with child chart state. → Keep this feature scoped to panel arrangement and allow the parent to control layout state.

## Migration Plan

Add `TradingChartGrid`, grid styles and public exports, then update the Playground with four independent children. Add component and package tests, README and a minor changeset. Verify the Playground and run `pnpm check`. Existing `TradingChart` consumers are unaffected.
