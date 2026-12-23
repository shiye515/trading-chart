# Design

## Context

See proposal.md for motivation and the spec delta for observable behavior. The current shapes menu contains Rectangle, Ellipse, Parallel Channel and Pitchfork; rectangles use two anchors, while Parallel Channel derives geometry from screen-mapped anchors. The [Gann Box support article](https://www.tradingview.com/support/solutions/43000518152-gann-box/) describes a price/time range divided into equal partitions.

## Goals / Non-Goals

**Goals:**

- Render a two-anchor box with synchronized time and price partitions.
- Preserve anchor-based geometry across viewport and price-scale changes.
- Reuse existing drawing selection, history and layout behavior.

**Non-Goals:**

- Diagonal Gann angle rays, user-editable ratios or settings UI.
- A pixel-square constraint or a new public drawing API.

## Decisions

1. **Treat the two anchors as ordered opposite corners.** Keep their UTC/raw-price values in the drawing object. Normalize the visible rectangle to left/right/top/bottom, but calculate each ratio in first-to-second anchor order so reversing corners does not reorder the ratios. A forced left-to-right/top-to-bottom anchor order was rejected because users commonly start from either swing direction.

2. **Use eight equal partitions as the default grid.** Ratios are `[0, 1/8, 1/4, 3/8, 1/2, 5/8, 3/4, 7/8, 1]` on both axes. This turns the documented equal time/price partitions into a fixed, testable first version. Custom ratios and diagonal angles are separate features.

3. **Map time by source-bar index and price by the active transform.** Map both UTC anchors to fractional source-bar indices for vertical time lines. In linear, percentage and indexed modes, interpolate raw price; in log mode, interpolate log price and convert each level back to raw price for labels. This matches the chart's horizontal bar-slot mapping. A single elapsed-millisecond calculation was rejected because session gaps would distort the displayed divisions.

4. **Share one derived geometry between rendering and hit-testing.** A geometry helper produces the normalized rectangle, seven internal vertical/horizontal segments and price-level labels. Renderer and hit-testing use the same segments. Compute points from indices/price scale rather than requiring anchors to be currently visible, so clipped portions remain available when panned.

5. **Reuse the existing two-anchor drawing flow.** Add internal `gannBox` DrawingType support, a native vector icon, the Geometric shapes menu item, Quick Search command and Object Tree label. Layout state already treats ordinary drawings as two-anchor objects. Since this is user-visible package behavior, add a minor changeset; no dependencies or public types are added.

## Risks / Trade-offs

- [Risk] Eight subdivisions may not match every user's preferred Gann settings. → Keep the ratios explicit and deterministic; a custom level editor can be proposed separately.
- [Risk] Irregular sessions make elapsed UTC time differ from visual bar distance. → Use source-bar indices, which match the chart's x-axis slots.
- [Trade-off] The box will not enforce equal pixel dimensions for one price unit and one time unit. → Keep the data box attached to its anchors; users can adjust chart scaling, consistent with the Gann Box's scale-sensitive use.

## Migration Plan

Implement and test a Gann Box grid helper, wire it into the shapes menu, Quick Search, renderer, hit-testing and layout validation, then add chart/UI tests, README text and a minor changeset. Run `pnpm check`, sync main specs, validate and archive the change before starting another. A scratch consumer project was not run; public props and types are unchanged.
