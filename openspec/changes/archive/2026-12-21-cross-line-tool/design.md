# Design

## Context

See `proposal.md` and the component delta. Horizontal line and Vertical line already use one anchor, while renderer and hit testing know how to span the complete plot dimension.

## Goals / Non-Goals

**Goals:**

- Add `crossLine` as a one-anchor drawing at a specific UTC time/raw price.
- Draw both full-width and full-height guides at the same anchor and select/edit them as one object.
- Reuse existing layout, drawing history and chart lifecycle.

**Non-Goals:**

- Replacing the transient pointer-following crosshair.
- Adding independent horizontal/vertical anchors or guide style settings.
- Snapping to bar events or creating a public API prop.

## Decisions

1. **Store one time/raw-price anchor.** The horizontal guide reads price and the vertical guide reads time; separate anchors were rejected because the guides must always intersect and move as one drawing.

2. **Render both guides through the existing plot geometry.** Reuse full-width and full-height line geometry, with a single shared style and selected handle at the intersection. A separate crosshair overlay state was rejected because Cross line is a persistent drawing.

3. **Hit-test both segments as one object.** Either guide selects the same drawing; the anchor handle is prioritized at the intersection. This makes the whole crosshair useful while preserving one-object history and layout semantics.

4. **Reuse the Trend line menu and one-click placement.** Add a distinct Cross line glyph and commit immediately on click, like Horizontal and Vertical line. A drag-to-place action was rejected because one click already provides both coordinates.

No separate downstream consumer app is required. Unit tests and the repository Playground will verify the behavior; package compatibility is covered by the existing full package suite.

## Risks / Trade-offs

- [Risk] One arm may be obscured by dense data near the crossing. → Use the existing line width and full hit tolerance, with the center handle drawn above the guides.
- [Trade-off] Both guides share style and visibility/lock state. → Keep them one object so operations cannot leave an orphaned arm.

## Migration Plan

Add `crossLine` to the drawing type and one-anchor layout validation; update line menu, renderer, hit testing, tests, docs and a minor changeset. Existing layouts need no migration.
