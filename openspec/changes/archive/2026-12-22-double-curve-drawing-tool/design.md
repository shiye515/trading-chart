# Design

## Context

See proposal.md and the spec delta for visible behavior. Curve geometry already projects three raw anchors and samples a quadratic Bézier. The chart's fixed-count multi-anchor session supports three points; Double Curve needs four ordered anchors and two paths sharing the same endpoints.

## Goals / Non-Goals

**Goals:**

- Reuse Curve's projection and Bézier sampler for both paths.
- Store one ordered four-anchor object with shared start/end and separate control points.
- Share the same sampled paths between rendering and hit-testing.

**Non-Goals:**

- Fill, extension, style dialogs, or Double Curve's appearance customization.
- Public API or dependency changes.

## Decisions

1. **Represent Double Curve as two quadratic paths.** Anchor order is start, end, control 1, control 2. Build path 1 from `[start, end, control 1]` and path 2 from `[start, end, control 2]`, reusing Curve's sample helper. A cubic Bézier was rejected because it yields one path, while Double Curve exposes two independently controlled paths with common endpoints.

2. **Use the existing fixed-count placement session with four anchors.** Add `doubleCurve` to the multi-anchor drawing set and give it a count of four. Preview uses a straight baseline after the endpoints, shapes path 1 after control 1, then previews both curves after control 2. The fourth click commits the object; Escape discards the pending anchors.

3. **Share the two sampled paths across renderer and hit-testing.** Render each as an unfilled stroke. Hit-test segments from both samples, and expose the four generic anchor handles. Whole-object movement translates all four raw anchors.

4. **Persist one object.** Layouts store the four raw anchors and standard line style, not derived screen samples. Existing history, lock/hide, deletion and symbol cleanup remain unchanged.

## Risks / Trade-offs

- [Risk] The two curves may cross or overlap. → Treat each path independently and keep both control handles editable; do not add automatic ordering constraints.
- [Risk] The preview after the third anchor has only one curved path. → Use the cursor as the second control point during the next preview; the fourth point commits both.
- [Trade-off] The tool exposes only one pair of shared endpoints and no fill. → Defer fills and additional curve styles to a separate change.

## Migration Plan

Add a two-path geometry helper and tests, then wire the four-anchor DrawingType, Line menu, Quick Search, renderer, hit-testing, Object Tree and layout validation. Test four-point preview/commit/cancel, control and endpoint edits, body movement, history and layout restore. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because the package API and dependencies do not change; behavior will be checked in the existing chart test suite.
