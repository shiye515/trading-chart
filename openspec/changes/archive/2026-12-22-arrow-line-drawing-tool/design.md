# Design

## Context

See proposal.md and the spec delta for visible behavior. The existing line tool flow already stores two UTC/raw-price anchors and previews between clicks. Icons has a separate one-point `arrowMarker`; Arrow line needs a directional head on a two-anchor segment.

## Goals / Non-Goals

**Goals:**

- Reuse the generic two-anchor drawing flow and lifecycle.
- Keep the arrowhead at the second anchor through scale and viewport changes.
- Use the same computed geometry for drawing, preview and hit-testing.

**Non-Goals:**

- Price labels, line statistics, rays, style dialogs or configurable head size.
- Public API or dependency changes.

## Decisions

1. **Use an internal `arrowLine` type.** Keep `arrowMarker` unchanged in Icons and add a separate Arrow line item to the Lines group. The generic two-anchor path handles placement and preview; adding Arrow line to the multi-anchor session was rejected because it requires exactly two anchors and already fits the ordinary two-click flow.

2. **Derive a filled arrowhead from the endpoint vector.** A geometry helper returns the shaft segment and triangular head. The head points to anchor 2 and uses a fixed 10 CSS-pixel maximum length, shortened proportionally when anchors are close. Lines shorter than 2 CSS pixels are not committed. Configurable size was rejected to keep the first release consistent with other fixed drawing defaults.

3. **Share geometry across render and hit-test.** Render the shaft to the arrowhead base and fill the triangle with the drawing color. Preview uses a dashed, translucent shaft and a matching head. Hit-testing measures the shaft and all three head edges; endpoint handles continue to use the generic two-anchor handle path.

4. **Use generic object persistence and history.** Store only the two raw anchors and line style. Layout validation expects two anchors. Object Tree displays the Arrow line name; generic selection, body translation, endpoint editing, lock/hide, history and source cleanup apply.

## Risks / Trade-offs

- [Risk] A short arrow could be obscured by its head. → Shrink the head proportionally for short but valid segments.
- [Risk] The Arrow line item could be confused with the Arrow marker. → Keep it in the Lines group and label it `Arrow line`; leave the Icons Arrow marker unchanged.
- [Trade-off] Head size and appearance are fixed. → Defer style controls to a separate drawing-style change.

## Migration Plan

Add and test arrow-line geometry, then wire the DrawingType, Lines menu, Quick Search, renderer, hit-testing, Object Tree and layout validation. Add chart tests for two-click preview/cancel, direction, movement, history and layout restore. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because the package API and dependencies do not change; behavior will be checked in the existing unit/integration suite.
