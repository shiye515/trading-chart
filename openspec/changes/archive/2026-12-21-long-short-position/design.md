# Design

## Context

See `proposal.md` and the component delta. The drawing model stores UTC/raw-price anchors and already supports multi-anchor selection, movement, history and layout persistence. Price range provides a nearby example of a persistent risk/reward-style rectangle and shared label rendering.

## Goals / Non-Goals

**Goals:**

- Add distinct long and short position drawing types using two anchors: entry and stop; the second anchor time also defines the drawing's horizontal extent.
- Derive one fixed target at 2R and display deterministic risk, reward and ratio statistics.
- Reuse existing two-anchor editing and persistence while keeping the position direction fixed.

**Non-Goals:**

- Account balance, leverage, quantity, currency and actual monetary P&L calculations.
- Configurable reward/risk ratio or independent target editing.
- New public props or storage adapters.

## Decisions

1. **Store two anchors and derive the target at 2R.** Anchor 0 is entry (time and price); anchor 1 supplies stop price and the time-span endpoint. For long, stop must be below entry and target is `entry + 2 * (entry - stop)`. For short, stop must be above entry and target is `entry - 2 * (stop - entry)`. A third stored target anchor was rejected because it duplicates derived state and could become inconsistent when entry/stop changes. Fixed 2R is the explicit initial scope; configurable ratios can be a later change.

2. **Add separate `longPosition` and `shortPosition` drawing types.** The type determines direction, eliminating a mutable direction field. These types use the standard two-anchor layout rule. A generic position type with a direction property was rejected because every layout and drawing consumer would need extra conditional validation.

3. **Use a pure helper for position metrics and projected prices.** The renderer and tests share the calculation for risk distance, target distance, percentages, ratio and target price; the existing Measure helper remains separate because it reports realized anchor-to-anchor movement rather than a proposed trade.

4. **Render two translucent zones over a shared horizontal interval.** The entry-to-target area uses the direction's favorable color, and the stop-to-entry area uses the adverse color. Draw entry, target and stop boundaries, plus a compact label. All levels are projected through the current price scale from raw prices. External images and an editor dialog were rejected; the two-anchor drag is sufficient to set the entry and stop.

5. **Reuse drag and object history behavior.** A drag preview stores entry and stop anchors; commit only when both width and height are at least 8 CSS pixels and stop is on the valid side. Existing endpoint/body editing changes entry/stop and recomputes the target. Stay in drawing mode controls repeated placement. Adding a position does not replace existing positions.

No isolated scratch project was used. Calculation and geometry will be tested in unit tests, and drag/layout behavior in the root suite and local Playground.

## Risks / Trade-offs

- [Risk] A short position's derived target may be nonpositive on a logarithmic price scale. → Reject a placement/edit when its target cannot be represented by the active scale; retain prior anchors during an invalid edit.
- [Risk] Fixed 2R may not fit every strategy. → Display the ratio clearly and leave ratio customization for a separate feature.
- [Trade-off] Two-anchor entry/stop input cannot independently drag the target. → The target always remains mathematically consistent at 2R.

## Migration Plan

No public API or dependency changes. Enable the two menu tools, add calculated rendering and layout validation, document the fixed 2R model and add a minor changeset. Existing layouts need no migration.
