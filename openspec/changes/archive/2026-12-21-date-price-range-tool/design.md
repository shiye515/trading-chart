# Design

## Context

See `proposal.md` and the component delta. Drawings store UTC/raw-price anchors; Rectangle supplies the two-corner geometry, while Price range reports signed movement and Measure remains a temporary overlay.

## Goals / Non-Goals

**Goals:**

- Add `datePriceRange` as a two-anchor persistent drawing.
- Display normalized UTC date bounds, absolute lower/upper prices, elapsed bars and absolute price span.
- Reuse rectangle selection, handle/body editing, history and layout persistence.

**Non-Goals:**

- Account P&L, signed return metrics or position sizing.
- Replacing Price range or changing temporary Measure.
- A separate date formatting preference or new public API prop.

## Decisions

1. **Keep two opposite-corner anchors.** Normalize the displayed time and price bounds but preserve anchor order and identity for editing. Four stored corners were rejected because they duplicate derived geometry and require custom handle rules.

2. **Reuse rectangle geometry and hit testing.** Draw a neutral translucent rectangle with a compact label. The label shows UTC start/end date-time, lower/upper raw prices, bars crossed and absolute price span. Reusing Price range's signed label was rejected because the new tool describes bounds rather than directional movement.

3. **Use a pure absolute-range metrics helper.** Find nearest loaded bar indexes for the time endpoints, clamp at data boundaries and calculate absolute price span. Format timestamps deterministically in UTC using built-in date APIs; no dependency or display-timezone setting is required.

4. **Add a distinct Prediction and measurement tool entry.** The drawing uses existing two-anchor history, layout, lock/hide and lifecycle behavior. Extending the temporary Measure overlay was rejected because the range must persist across layouts and Undo/Redo.

No isolated scratch project was used. Unit, renderer, hit/root tests and local Playground will verify behavior; the package suite verifies the built export.

## Risks / Trade-offs

- [Risk] UTC date labels may differ from the display timezone. → Include `UTC` explicitly; drawing anchors themselves are UTC.
- [Risk] Reversed drag direction can reverse raw anchors. → Normalize only displayed bounds while retaining anchor order for handle editing.
- [Trade-off] The absolute range does not indicate signed gain/loss. → Keep Price range as the separate signed-movement tool.

## Migration Plan

Add the type/helper, box renderer/label, menu item, tests, README and minor changeset. Existing layouts require no migration.
