# Design

## Context

See proposal and indicator-pane resizing delta. `layoutIndicatorPanes` currently divides available plot height equally among visible separate panes. `TradingChart` already serializes stable chart state through an optional, versioned layout field set.

## Goals / Non-Goals

**Goals:**

- Let users resize the price pane and adjacent indicator panes with pointer or keyboard.
- Preserve per-chart pane proportions through container resizes and chart layout save/load.
- Keep minimum visible heights and existing equal-height behavior for charts without saved preferences.

**Non-Goals:**

- Resizing pane widths, changing price scales, changing time view, or supporting touch-specific pane dragging.
- Adding dependencies or changing the public component API.

## Decisions

1. **Pass pane height ratios to the existing geometry allocator.** Store ratios relative to total plot height; derive actual heights on each resize. Reuse the existing 120px price minimum and 48–140px indicator limits, and distribute any constrained remainder without dropping visible panes.

2. **Render DOM separators over the canvas.** Use focusable horizontal `role="separator"` controls with `aria-valuenow/min/max`. Pointer events on the canvas alone would not expose resize controls to keyboard or assistive technology; native browser resize handles or a new splitter package would add inconsistent behavior or dependencies.

3. **Adjust only the neighboring panes.** Moving the price/first-pane divider changes the price height and first indicator height; other dividers transfer space only between their adjacent indicators. ArrowUp/ArrowDown use one 8px step and the same clamping rules.

4. **Store optional ratios in the existing chart layout payload.** Old version-1 records without the field parse as unspecified and retain equal allocation. Keep the schema version because the new field is optional and backward compatible; do not add it to the public prop API.

5. **Use the existing Playground for behavioral verification.** The repo's local Playground is the scratch app; the pointer/keyboard and save/restore behavior will be exercised there before acceptance. No behavioral claim has been verified in this plan.

## Risks / Trade-offs

- [Risk] A narrow or short container can make all requested panes impossible to show at their preferred sizes. → Enforce the minimum price height, keep every visible pane at or above its minimum, and scale or reset preferred ratios when space is insufficient.
- [Trade-off] Pane ratios are saved in opaque per-chart layout content. → Parse the field as optional and test legacy layouts without it.

## Migration Plan

Extend indicator pane geometry and layout-state parsing, add the interactive separators, and test geometry, pointer/keyboard bounds and legacy save/restore. Verify in the existing Playground, document the interaction, add a minor changeset and run `pnpm check`. No data or dependency migration.
