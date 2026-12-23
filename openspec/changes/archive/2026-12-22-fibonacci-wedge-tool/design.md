# Design

## Context

See proposal.md for motivation and the spec delta for observable behavior. The chart already derives screen-space forward arcs from two raw anchors, and it has a reusable Fibonacci ratio set in its drawing geometry. A Wedge needs two framed boundaries, multiple radii, and a translucent band while keeping both anchors editable.

## Goals / Non-Goals

**Goals:**

- Project eleven forward arc levels around a two-anchor trend direction.
- Show the wedge's two straight boundaries and translucent interior.
- Recompute and hit-test the same geometry as the chart scale changes.

**Non-Goals:**

- Per-level coefficient/color/visibility controls or templates.
- Changes to Fibonacci Arcs, Circles or Spiral.

## Decisions

1. **Use the first anchor as origin and the second as the unit-radius calibration point.** Map both anchors through the current bar-index and price scale. Their screen-space distance is the base radius, and their direction is the wedge centerline. Data-space radii were rejected because time and price units differ and log price changes the screen mapping.

2. **Use eleven fixed Fibonacci ratios.** Use 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236 and 4.618. Ratio 1 passes through anchor 2. Additional per-level settings exist in the reference library but are deferred with saved templates; the existing level editor only models horizontal levels.

3. **Frame the wedge symmetrically around the anchor direction.** Project forward semicircular arcs centered at the first anchor, with each arc spanning ±45 degrees around the centerline. The two outer radial edges follow those angles to ratio 4.618; fill the sector between them with a low-opacity band. The 45-degree spread is a first-version assumption for a readable wedge from only two anchors; a data-calibrated spread would require an extra input the current drawing does not have. The explicit number of arcs and their ratio placements remain the source of support-resistance levels.

4. **Share derived paths between rendering and hit-testing.** Return sampled arc segments, both boundaries, and a closed fill polygon from one geometry helper. Clip paths at the price plot. Keep only UTC/raw-price anchors in saved objects; recompute after pan, zoom, interval and price-scale changes.

5. **Reuse two-anchor drawing registration.** Add internal `fibonacciWedge` type support, native icon, toolbar/search entries, Object Tree label and layout validation. No public API or dependency changes; add a minor changeset for the user-visible capability.

## Risks / Trade-offs

- [Risk] A fixed 45-degree spread may differ from some visual interpretations of a wedge. → Keep the spread centered on the selected trend direction and document it as the first-version geometry.
- [Risk] Outer levels can extend beyond the viewport. → Clip geometry at the plot while preserving visible path segments for selection.
- [Trade-off] Users cannot customize levels or fill settings. → Defer to a future shared Fibonacci drawing-settings change.

## Migration Plan

Implement and test geometry first, then wire renderer, hit-testing, tool/search/layout registration and chart interaction. Update README and add a minor changeset; run package and full checks, sync specs, validate and archive before starting another change. This plan uses screen-coordinate formulas but was not executed in a scratch project; focused geometry tests will verify the formula during apply.
