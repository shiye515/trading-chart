# Design

## Context

See proposal.md for motivation and the spec delta for observable behavior. Brush already owns freehand pointer sampling, minimum-stroke validation and UTC/raw-price path projection. Highlighter can reuse that gesture/path infrastructure and vary only the committed internal drawing type and paint treatment.

## Goals / Non-Goals

**Goals:**

- Use the same mouse/touch sample stream and 8 CSS-pixel minimum as Brush.
- Render one broad translucent path without obscuring the chart.
- Reuse drawing selection, movement, history and layout semantics.

**Non-Goals:**

- Per-object line-width/opacity controls, eraser, pressure input or a separate point-sampling algorithm.
- Public API or dependency changes.

## Decisions

1. **Share the Brush gesture session and sampling helpers.** Both tools store the same sampled UTC/raw-price anchors, use the same 2 CSS-pixel sample spacing, and commit once after the same 8 CSS-pixel minimum. The transient session records which tool started it so release commits `brush` or `highlighter` correctly. A separate sampling pipeline was rejected because it could make paths differ based on the selected tool.

2. **Use fixed Highlighter rendering values.** Store the current chart drawing color and an 8 CSS-pixel line width on the drawing object; render it with 35% global alpha and rounded caps/joins. Preview uses the crosshair color with the same width and alpha. A separate overlay canvas or filled polygon was rejected because the existing clipped drawing canvas already supports translucent strokes and keeps hit-testing aligned with saved paths.

3. **Treat Highlighter as one variable-anchor polyline.** Reuse the existing path projection and body hit-testing; do not expose per-sample handles. The layout parser accepts two or more finite anchors, and movement translates the whole path. Keep a distinct `highlighter` internal DrawingType so Object Tree, history, selection and serialization identify the chosen tool.

4. **Follow existing tool continuation behavior.** After a valid stroke, return to Cursor unless Stay in drawing mode is active. Escape, pointer cancel, tool switch, source change and clear-all discard only unfinished paths.

## Risks / Trade-offs

- [Risk] Multiple applications of alpha can make overlaps darker. → Render each stroke as one path in one canvas stroke operation.
- [Risk] A fixed 8 CSS-pixel width may be broad for dense charts. → Use rounded ends and joins; provide customization in a later style-settings change.
- [Trade-off] Highlighter and Brush cannot have separate sample spacing or minimum length. → Share the proven Brush interaction to keep pointer behavior consistent.

## Migration Plan

Add focused render tests for width/alpha and shared-path tests, then wire menu/search/layout/Object Tree and chart gestures. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before the next change. This design was not run in a scratch project; geometry reuse and canvas blending will be verified with focused unit tests during apply.
