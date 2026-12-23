# Design

## Context

See proposal.md and the spec delta for user-visible behavior. The current drawing model stores an ordered anchor array, and Brush/Highlighter already persist variable-length paths. Their placement is a pointer-held freehand gesture. Fixed multi-anchor drawings use a separate session with a predetermined count; Polyline needs explicit clicks and a finish gesture.

## Goals / Non-Goals

**Goals:**

- Add a variable-anchor open path without changing Brush sampling.
- Keep one shared ordered anchor list for rendering, hit-testing, editing, history and layout.
- Finish from mouse, touch and keyboard while suppressing a repeated final point.

**Non-Goals:**

- Filled/closed shapes, spline curves, freehand smoothing or per-segment styles.
- Public API or dependency changes.

## Decisions

1. **Use a separate variable-anchor placement session.** Keep the fixed-count `multiAnchorDrawingRef` for patterns and channels. A `polylineDrawingRef` stores confirmed vertices; `drawingPreviewRef` stores those vertices plus the temporary cursor vertex. This avoids overloading the Brush pointer-capture session or assigning a fake fixed count.

2. **Finish from explicit gestures.** A normal click adds a vertex. Desktop double-click and Enter finish; touch double-tap finishes using the existing double-tap time/distance rules. The repeated point from a double-click/tap is ignored when it is within 2 CSS pixels of the last vertex. Escape clears the session. Fewer than two distinct vertices cannot commit. A finish button in the toolbar was rejected because it would add persistent chrome for a mode that already has conventional finish gestures.

3. **Render and hit-test an open path from consecutive segments.** Each segment connects anchors `i` and `i + 1`; no closing segment or fill is added. The same projected segment list is used for canvas strokes and body hit-testing. All anchors remain editable handles, and generic body translation moves the full ordered list.

4. **Persist variable anchor count.** Layout validation accepts at least two finite vertices for Polyline and preserves their order. The object stores its line style and anchors only. It reuses existing lock/hide/delete/history/source-cleanup behavior.

## Risks / Trade-offs

- [Risk] A quick touch double-tap may be mistaken for a new close vertex. → Use the existing double-tap timing and distance tolerance, ignore the duplicate point, and keep Enter available on keyboards.
- [Risk] Long paths add rendering and hit-test work. → Project and traverse only stored vertices; add tests for multiple segments and no closing edge.
- [Trade-off] Completion requires an explicit gesture. → This keeps single taps available for adding vertices and avoids a new toolbar control.

## Migration Plan

Add the variable-anchor session and path geometry, then wire the Line menu, Quick Search, renderer, hit-testing, Object Tree and layout validation. Cover click/preview/finish/cancel, touch completion, vertex/body editing, history and layout restore in unit/integration tests. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because the public API and dependencies do not change; behavior will be verified in the existing test suite.
