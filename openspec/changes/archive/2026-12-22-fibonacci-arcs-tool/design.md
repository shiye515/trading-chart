# Design

## Context

See proposal.md for motivation and the spec delta for observable behavior. Existing Fibonacci Fan maps two raw anchors into the current plot and projects rays; Fibonacci Arcs need the same anchor and price-scale mapping but curved geometry. The official [Fib Speed Resistance Arcs article](https://in.tradingview.com/support/solutions/43000518157-fib-speed-resistance-arcs/) describes arcs crossing a trend line at selected distance percentages.

## Goals / Non-Goals

**Goals:**

- Project the default 38.2%, 50% and 61.8% forward arcs from two anchors.
- Keep arcs and their price labels attached to the anchors across chart view changes.
- Use one derived geometry for rendering and hit-testing.

**Non-Goals:**

- User-editable ratios, colors or opacity controls.
- Fibonacci Spiral, Wedge or other arc-based tools.

## Decisions

1. **Use current plot coordinates for the arc radius.** Map the raw anchors through the active time and price axes, then measure their screen-space distance. For each ratio `r`, use a circle centered at the origin with radius `r × anchorDistance`; draw the 180-degree arc centered on the origin-to-endpoint direction. The arc crosses that baseline at `origin + r × (endpoint - origin)`. Data-space circles were rejected because time slots and price units have different scales and log mode changes the y mapping.

2. **Use three fixed default ratios.** Ratios are 0.382, 0.5 and 0.618. A shared path helper returns sampled arc points and the baseline intersection/price label point for each ratio. Renderer and hit-testing reuse those paths so visible arcs and selectable arcs stay aligned. Custom ratios are deferred; the existing Fibonacci level editor is designed for horizontal levels and does not directly model arcs.

3. **Recompute from raw anchors every render.** Keep only the two UTC/raw-price anchors in the drawing object. Map anchor times by source-bar index and prices through the active `PriceScale`; derive arc points after pan, zoom, interval or scale-mode changes. When an anchor is offscreen but still maps to loaded source bars, retain its unclipped screen point and clip arc segments at the plot boundary.

4. **Reuse the two-anchor drawing lifecycle.** Add internal `fibonacciArcs` DrawingType support, an in-house vector toolbar icon, Quick Search command, Object Tree label and layout validation. Do not add it to public exports or dependencies. Since this adds user-visible package behavior, add a minor changeset.

## Risks / Trade-offs

- [Risk] Circle geometry changes visually with chart scaling. → Recompute from the current mapped anchors; this is the display-space arc definition.
- [Risk] The three default arcs can be partly outside the plot. → Clip them to the plot and keep valid segments hit-testable.
- [Trade-off] Users cannot customize ratios in this change. → Keep the default three arcs focused; propose a general per-level settings extension separately.

## Migration Plan

Implement and unit-test an arc geometry helper, then add toolbar/search/type registration, renderer, hit-testing, layout validation and chart interaction tests. Update README and add a minor changeset; run `pnpm check`, sync main specs, validate and archive the change before creating another. A scratch consumer project was not run because the package's public props and types do not change.
