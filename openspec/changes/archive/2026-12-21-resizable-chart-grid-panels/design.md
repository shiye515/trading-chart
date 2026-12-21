# Design

## Context

See proposal and resizable chart-grid delta. `TradingChartGrid` already maps each preset to CSS grid tracks and keeps hidden chart children mounted.

## Goals / Non-Goals

**Goals:**

- Allow users to change column and row proportions without affecting chart-local state.
- Keep keyboard and pointer resizing equivalent and accessible.
- Keep each pane large enough for its chart by enforcing fixed split bounds.

**Non-Goals:**

- Persisting split ratios across grid changes, reloads or saved chart layouts.
- Independent width ratios for the top and bottom halves of a four-panel grid.

## Decisions

1. **Store two ratios in grid component state.** Keep one column split and one row split, both initially 50%, clamped to 20–80%. Two-column and two-row presets use the matching ratio; four-panel layout uses both ratios.

2. **Reserve an 8px CSS grid track for each separator.** Panels occupy the outer tracks, separators the middle track. In four-panel layouts the vertical and horizontal handles are split into separate segments around an empty intersection so each axis can be targeted independently.

3. **Use Pointer Events with pointer capture.** Compute the ratio from the grid pane bounds, subtracting padding and separator width; release capture on pointer-up or cancel.

4. **Expose separators as keyboard controls.** Use `role="separator"`, orientation, min/max/current values and a focus ring. Arrow keys adjust by five percentage points in the matching axis direction.

## Risks / Trade-offs

- [Risk] Nested chart controls may react to separator drags. → Capture the pointer on the separator and disable touch gestures on its hit area.
- [Trade-off] Ratios reset when the grid component remounts. → Keep the existing controlled grid-layout API and defer persistence as a separate capability.

## Migration Plan

Add split state and separator elements to `TradingChartGrid`, update its CSS and pointer/keyboard tests, and validate resizing in all multi-panel presets. Update README and add a minor changeset; run Playground acceptance and `pnpm check`. Single chart rendering and child chart state remain unchanged.
