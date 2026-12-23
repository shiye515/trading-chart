# Design

## Context

See proposal.md and the spec delta for user-visible behavior. The chart already has a fixed-count multi-anchor session that previews each pending point. Fibonacci Arcs, Ellipse and Fibonacci Spiral have separate geometry helpers; Curve needs one three-anchor path shared by rendering and hit-testing.

## Goals / Non-Goals

**Goals:**

- Reuse the fixed three-anchor placement, selection, history and layout path.
- Store start, end and control anchors in raw UTC/price coordinates.
- Keep rendered and hit-tested curve geometry consistent through chart transforms.

**Non-Goals:**

- Double Curve, filled areas, extensions, configurable line styles or public APIs.
- Adaptive curve fitting from Brush/Polyline vertices.

## Decisions

1. **Use three fixed anchors.** Anchor 1 is the start, anchor 2 the end, and anchor 3 the quadratic control point. Add `curve` to the existing fixed-count multi-anchor set. A variable-point path was rejected because this tool describes one adjustable arc, not a sequence of segments.

2. **Flatten the quadratic Bézier into a shared sampled path.** Project all three anchors through the current chart scale, then evaluate the quadratic Bézier at 32 evenly spaced parameters. Renderer and hit-testing consume the same ordered sample points. This was chosen over native `quadraticCurveTo`, which would need a separate approximation for hit-testing and could make selection geometry disagree with the visible stroke.

3. **Preview incrementally.** With only a start anchor, preview a straight segment to the pointer. With start and end confirmed, preview the quadratic curve using the pointer as the control point. The third click commits the curve; Escape discards the pending anchors.

4. **Keep the curve open and unfilled.** Stroke the sampled points with the current drawing color and width; render all three anchor handles while selected. Generic body movement, lock/hide, history, layout and source cleanup remain in effect.

## Risks / Trade-offs

- [Risk] A fixed sample count could look coarse on very large chart canvases. → Use 32 segments for the first release and test small/large curves; adaptive subdivision can be revisited if artifacts appear.
- [Risk] Users may confuse Curve with Fibonacci Arcs. → Put Curve in Lines, label it `Curve`, and keep Fibonacci Arcs in the existing Fibonacci tools.
- [Trade-off] Only one curve segment is supported. → Defer Double Curve to a separate change.

## Migration Plan

Add the quadratic geometry helper and tests, then wire Curve into the fixed three-anchor session, renderer, hit-testing, Object Tree and layout validation. Test preview, cancellation, all three handles, body movement, history and layout restore. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because the public API and dependencies do not change; behavior will be checked in the existing chart test suite.
