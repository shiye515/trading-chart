# Design

## Context

The main renderer currently generates both grid directions from the same price/time tick lists and paints them in one unconditional path. Chart-level settings already persist display preferences in layout state, and the Appearance tab owns visual controls. The immediately preceding volume-overlay setting establishes a backward-compatible parse pattern for new booleans.

## Goals / Non-Goals

**Goals:**

- Independently control horizontal price grid lines and vertical time grid lines.
- Keep the current visible default and preserve settings through saved layouts.
- Keep ticks, axes, data and viewport unchanged when either guide direction is hidden.

**Non-Goals:**

- Changing grid color, dash, tick generation or individual indicator-pane reference lines.
- Changing theme colors or adding public component props.

## Decisions

1. **Store two booleans in layout state.** Use `showHorizontalGrid` and `showVerticalGrid`, both defaulting to `true`. Parse absent values as `true` so existing layout schema version 1 documents continue to load. A single `showGrid` flag was rejected because users may want only price or only time references.

2. **Put both checkboxes in Appearance.** Add `Show horizontal grid lines` and `Show vertical grid lines` beside theme selection. Their separate labels and checked states make the independent behavior clear; placing them in Scales was rejected because they do not alter scale calculations.

3. **Gate each renderer loop separately.** The renderer will skip horizontal price-tick guides when `showHorizontalGrid` is false and skip vertical time-tick guides when `showVerticalGrid` is false. Continue rendering ticks and axis labels. Separate indicator-pane grids remain unchanged.

4. **Keep the preferences chart-local.** Follow existing theme and layout state ownership; do not expose new React props or synchronize across chart-grid panels.

## Risks / Trade-offs

- [Risk] Users may interpret vertical guides as data markers. → Label the checkbox explicitly as time grid lines.
- [Risk] Old layouts lack both fields. → Default each independently to `true` while parsing.
- [Trade-off] Grid visibility is saved with chart layouts rather than being a global browser preference. → This matches other visual chart settings and per-panel layout behavior.

## Migration Plan

Add two layout booleans with legacy defaults, Appearance controls and independent renderer conditions. Test each direction on/off, verify axes and bars remain, and round-trip both values through layout parsing. Update README, run format checks and `pnpm check`, then sync/validate the spec. No scratch project has been run.
