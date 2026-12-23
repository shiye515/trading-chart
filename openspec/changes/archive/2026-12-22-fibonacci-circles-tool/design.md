# Design

## Context

See proposal.md for motivation and the spec delta for observable behavior. Existing Fibonacci Arcs already maps two anchors into the current plot and samples screen-space paths. Fibonacci Circles use the same center/radius model but draw full circles; the Charting Library override reference exposes eleven default coefficients from 0.236 through 4.618.

## Goals / Non-Goals

**Goals:**

- Draw eleven full circles from a center and radius-reference anchor.
- Recalculate circle radii and intersection labels from the active chart mapping.
- Reuse the two-anchor drawing and object lifecycle.

**Non-Goals:**

- User-edited level values, visibility/color settings, or saved templates.
- Fibonacci Spiral, Wedge, Gann tools, or a new public drawing API.

## Decisions

1. **Use two anchors to define center and base radius.** Map both UTC/raw-price anchors through the current bar-index and price-axis projection. The first point is the circle center; the screen-space distance between points is the base radius. Ratio `r` draws a full circle of radius `r × distance`. This follows the existing display-space Arcs geometry; data-space radii were rejected because time and price have different units and the price mapping can be logarithmic.

2. **Use the Charting Library default eleven coefficients.** Radii are 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236 and 4.618 times the base radius. Ratio 1 passes through the second anchor. The documented custom-level editor is deferred; a shared settings editor can be proposed separately after the basic circle geometry is in place.

3. **Sample circles once for render and hit-testing.** A geometry helper returns each circle's sampled points and its baseline-intersection point. Renderer and hit-testing consume the same samples; the intersection's y coordinate maps back through the current price scale for its raw-price label. Clip paths at the plot boundary; retain paths whose center has been panned offscreen but still maps to loaded source bars.

4. **Store only raw anchors.** Save two UTC/raw-price anchors and derive centers, radii and path samples on demand. Add internal `fibonacciCircles` DrawingType support, a native icon, toolbar/Quick Search registration, Object Tree label and layout validation. No dependency or public type is added; add a minor changeset for the package behavior.

## Risks / Trade-offs

- [Risk] Large ratios can put most of a circle outside the plot. → Clip arcs to the plot while retaining visible samples for hit-testing.
- [Risk] Log-scale circles cannot use non-positive anchor prices. → Reject invalid log anchors without creating an object.
- [Trade-off] Users cannot customize the eleven levels or save level templates in this change. → Keep the standard default set; a settings change can extend per-level editing later.

## Migration Plan

Implement and unit-test circle geometry, then wire toolbar/search/type registration, renderer, hit-testing, layout validation and chart interactions. Update README and add a minor changeset; run `pnpm check`, sync specs, validate and archive before starting another change. A scratch consumer project was not run because the package's public props and types do not change.
