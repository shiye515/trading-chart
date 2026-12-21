# Design

## Context

See proposal and the Andrews Pitchfork delta. The chart already supports three-anchor drawings, object lifecycle, selection handles and generic trend-line clipping.

## Goals / Non-Goals

**Goals:**

- Add a three-click pitchfork using anchor 1 as origin and anchors 2/3 as boundaries.
- Draw the forward median ray through the midpoint of anchors 2/3, plus parallel forward rays through those anchors.
- Clip all three rays to the visible plot while preserving raw UTC/time-price anchors.
- Reuse multi-anchor placement, layout, hit testing, history, locking and hiding.

**Non-Goals:**

- Pivot detection, trend analysis, fills or alerts.
- Alternative pitchfork variants or user-defined ray extents.
- New props or public type exports.

## Decisions

1. **Reuse three-anchor placement.** Add `pitchfork` to the existing three-anchor tool set. This keeps click preview and cancellation behavior consistent with Parallel Channel and Fibonacci Extension.

2. **Compute screen-space rays from time-price anchors.** Each render converts anchors through the current price/time scales, computes median direction from origin to the midpoint of the two boundary pivots, then draws three forward rays. The stored anchors remain independent of viewport and scale.

3. **Clip each forward ray against the plot rectangle.** Use parametric line/rectangle intersection and restrict the parameter to `t >= 0`; this handles rays that enter the viewport after their anchor and keeps rendering inside the price area. The existing full-line helper is unsuitable because it draws backward through the origin.

4. **Hit-test the same clipped segments.** The median and both boundaries use the same geometry output for rendering and selection, so hit testing agrees with visible lines.

## Risks / Trade-offs

- [Risk] Degenerate anchors can make the median direction zero. → Return no segments for a zero-length direction while retaining editable anchors.
- [Risk] A boundary pivot may be outside the viewport. → Clip its forward ray to the plot and keep its stored handle available whenever visible.
- [Trade-off] All rays use screen-space parallelism under the current scale. → Recompute geometry after every scale or viewport change to preserve the selected chart-space anchors.

## Migration Plan

Add the `pitchfork` drawing type, menu entry, clipping helper, renderer/hit test/layout support, README and minor changeset; run drawing/root/package tests, Playground QA and `pnpm check`.
