# Design

## Context

See `proposal.md` and the Parallel Channel component delta. Drawings already store anchor arrays, while most tools use two-anchor preview and commit. Layout validation currently expects one anchor for selected types and two for the rest; hit testing checks handles before object bodies.

## Goals / Non-Goals

**Goals:**

- Add a three-anchor `parallelChannel` drawing.
- Render a baseline, a parallel offset boundary, a center line and a translucent band.
- Support incremental three-click preview, cancellation, endpoint editing, whole-channel movement, persistence and history.

**Non-Goals:**

- A configurable centerline, channel fill or line styles.
- Automatic regression/trend calculations or a market-data-derived channel.
- Public props or new dependencies.

## Decisions

1. **Store three time/raw-price anchors.** The first two define the baseline segment; the third identifies the offset side and width. A vector offset property was rejected because it would need custom serialization and edit semantics.

2. **Compute the channel offset in projected screen coordinates.** Project all anchors to the current plot, form a normalized perpendicular to the first-to-second segment, and project the third anchor's displacement onto it. This signed distance translates the baseline to form the parallel boundary. The center line is halfway between the two boundaries. Using raw-price delta as a constant vertical offset was rejected because it would not remain visually perpendicular when time/price scales differ or the chart uses a nonlinear price mode.

3. **Use three clicks with incremental preview.** First click starts the baseline, second fixes its endpoint, and pointer movement previews the offset until the third click commits. A two-click drag gesture was rejected because it cannot independently define baseline direction and channel width.

4. **Render and hit-test shared derived geometry.** One helper returns both boundaries, centerline and band corners from the projected anchors. The renderer and hit tester consume these same paths so visible geometry and selection agree. A bounding box-only hit region was rejected because it selects empty corners outside the channel band.

5. **Reuse generic anchor editing/history/layout.** All three anchors are ordinary drawing anchors. Body drag translates all; endpoint handles change the selected anchor; the band and centerline recompute. Existing history coalescing, lock/hide/delete and cleanup stay unchanged.

No isolated scratch project was used; the design will be verified with unit/root tests and the local Playground. Existing package tests cover the built distribution.

## Risks / Trade-offs

- [Risk] The first two anchors may overlap or be nearly identical. → Treat a near-zero baseline length as non-renderable and do not hit-test its body; its anchors remain editable.
- [Risk] The third point may lie on the baseline, producing zero width. → Render the baseline with no filled band; retain the third handle so the user can widen it.
- [Trade-off] Width is a perpendicular screen-space distance. → This matches the visible channel geometry and keeps boundaries parallel on the active scale.

## Migration Plan

Add `parallelChannel` type/layout count, geometry helper, renderer/hit tests, three-click interaction, menu, docs and a minor changeset. Existing layout content requires no migration.
