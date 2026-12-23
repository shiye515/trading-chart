# Design

## Context

See proposal.md for motivation and the spec delta for observable behavior. `DrawingObject` already stores variable-length `DrawingAnchor[]`, the drawing state has a transient preview reference, and the renderer/hit-test can consume derived paths from anchors. Brush adds a pointer-held sampling session rather than a fixed click count.

## Goals / Non-Goals

**Goals:**

- Capture a smooth-enough freehand stroke in UTC/raw-price space from mouse or touch.
- Keep the transient path separate from committed drawing history until release.
- Reuse the existing drawing selection, move, history and layout behavior.

**Non-Goals:**

- Pressure-sensitive input, eraser, highlighter transparency, Bézier handles or per-point editing.
- Public API, external dependencies or persisted drawing-style settings.

## Decisions

1. **Track Brush as a pointer gesture, not a multi-click drawing.** On pointer down start a transient Brush sample list with the first data anchor; on pointer move append a point only after the pointer travels at least 2 CSS pixels from the last sample; on pointer up commit once if total path length is at least 8 CSS pixels and at least two distinct points remain. A plain click therefore creates no Brush. Modeling it as a fixed-anchor or multi-click tool was rejected because freehand movement is the defining input.

2. **Store raw anchors and sample in screen space.** Convert each accepted pointer sample through the active chart mapping to UTC/raw price, then reproject through current scales for rendering. Pan, zoom and price-scale changes do not rewrite saved samples. An existing long-press/axis gesture must retain its current precedence; Brush only captures pointer movement that began within the price plot.

3. **Reuse DrawingPreview for the live path and DrawingObject for the committed stroke.** Keep the provisional sample array in the chart's drawing session, publish it through preview on movement, and create one `brush` object on release. Escape, pointer cancel, tool switch, symbol/data-source change and clear-all discard the transient stroke. This avoids adding intermediate points to undo history. On commit, return to Cursor unless Stay in drawing mode is enabled, consistent with existing drawing tools.

4. **Treat each Brush as a polyline.** A shared point-projection helper maps every anchor and skips invalid/offscreen samples only for the visible path, while preserving the raw anchors. Render one rounded stroke. Hit-test all consecutive projected segments; selection moves the whole anchor list. Layout validation allows variable point count but requires at least two valid finite anchors for a saved Brush.

## Risks / Trade-offs

- [Risk] Dense pointer events can create large saved paths. → Sample only after 2 CSS pixels of movement; do not reduce the user-visible stroke detail further.
- [Risk] Touch long-press navigation could conflict with drawing. → Keep existing gesture precedence and start Brush sampling only after the drawing tool owns a plot gesture.
- [Trade-off] Brush points are not individually editable. → Keep body movement and whole-object selection; individual handles would be a separate interaction design.

## Migration Plan

Implement and test path sampling/thresholds first, then wire pointer lifecycle, renderer, hit-testing, menu/search/layout registration and chart interaction. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before the next change. No scratch project was run while planning because this package behavior is internal to the chart; focused tests will validate gesture sampling and rendering during apply.
