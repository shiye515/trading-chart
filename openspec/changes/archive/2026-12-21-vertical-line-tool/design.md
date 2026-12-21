# Design

## Context

See `proposal.md` and the component delta. `horizontalLine` already uses a one-anchor drawing and a full-plot stroke; line tools share an existing menu and object lifecycle.

## Goals / Non-Goals

**Goals:**

- Add `verticalLine` as a single-time-anchor drawing type.
- Render and hit-test it across the price plot, with editing that changes time only.
- Preserve the selected drawing, layout, undo/redo and symbol cleanup behavior.

**Non-Goals:**

- Vertical ray, label text, event snapping or a new settings dialog.
- Replacing or changing the existing Horizontal line.

## Decisions

1. **Use one UTC/raw-price anchor, rendered by time.** The click already yields an anchor compatible with current storage. The stored raw price is not used for drawing placement, so price-axis inversion/mode changes cannot move the vertical line. Two anchors were rejected because a vertical guide has no price extent.

2. **Reuse the line tools menu and one-click creation.** Add a distinct Vertical line menu item and an original vertical glyph; commit immediately on click like Horizontal line. A drag-to-place tool was rejected because its price coordinate would not affect the guide.

3. **Render from plot top to plot bottom and hit-test the same segment.** Place the selected handle at the line's plot midpoint. When the line body/handle moves, update its UTC time while preserving its stored price. This keeps selection reachable throughout the plot while matching the line's time-only visible geometry.

4. **Use existing drawing/layout lifecycle infrastructure.** `verticalLine` is a one-anchor type; no additional object fields, public API or dependencies are needed. A separate vertical-line state model was rejected.

No separate downstream sample project was used. Verification will use unit tests and the repository Playground; package compatibility will be exercised by the existing full package suite.

## Risks / Trade-offs

- [Risk] A selected line hit area is narrow. → Use existing drawing hit tolerance around the full vertical segment and place its handle at the plot midpoint.
- [Trade-off] The stored anchor includes a price that has no visual effect. → Preserve it on edit and use time as the only visible coordinate.

## Migration Plan

Add the type, menu entry, full-height renderer, time-only move behavior, tests, README text and a minor changeset. Existing layouts need no migration.
