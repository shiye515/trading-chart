# Design

## Context

See `proposal.md` and the component delta. `horizontalLine` ignores the anchor time and spans the full plot. `ray` uses two anchors to project a diagonal segment. The generic drawing state, history and layout already support one-anchor objects.

## Goals / Non-Goals

**Goals:**

- Add `horizontalRay` as a persistent one-anchor line.
- Project from the anchor's bar center at its raw price to the visible right edge.
- Reuse generic selection, one handle, body movement, layout and history.

**Non-Goals:**

- Replacing full-width Horizontal line or two-anchor diagonal Ray.
- Alerts, axis price labels or public API additions.

## Decisions

1. **Store one UTC/raw-price anchor.** The anchor defines both the line's start time and level. A two-anchor representation was rejected because the ray is horizontal and its price can be derived from the first point alone.

2. **Render from the anchor to the right plot edge.** Use the existing plot clipping and price mapping, so viewport/scale changes preserve the raw price and time start. Reusing Horizontal line was rejected because it draws left of the anchor; reusing Ray was rejected because it requires two points and changes slope.

3. **Add a dedicated line-menu item and glyph.** Keep the full-width horizontal line and diagonal Ray entries unchanged; a distinct menu item makes the three behaviors clear.

4. **Reuse generic one-anchor lifecycle.** No additional object fields are needed; anchor edit/body movement, lock/hide, history and layouts use existing drawing state. No isolated scratch consumer app was used; unit, root, Playground and full-package checks will verify behavior.

## Risks / Trade-offs

- [Risk] Anchor near the right edge yields a short segment. → Keep the actual start visible and extend only through remaining plot width; this preserves the selected time semantics.
- [Trade-off] The tool cannot extend left. → Use Horizontal line when a full-width level is desired.

## Migration Plan

Add the type/layout case, icon/menu entry, renderer, hit testing, tests, README and a minor changeset. Existing layouts remain valid.
