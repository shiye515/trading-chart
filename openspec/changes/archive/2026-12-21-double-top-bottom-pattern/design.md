# Design

## Context

See proposal and the Double Top/Bottom spec delta. Pattern drawings share the existing multi-anchor creation, selection, history and layout model. Triangle and Head and Shoulders already establish the Patterns menu and multi-anchor renderer path.

## Goals / Non-Goals

**Goals:**

- Infer Double Top or Bottom from the three ordered raw-price anchors without a tolerance or configurable parameters.
- Share pattern geometry between drawing, hit testing and editing.
- Preserve the existing three-click preview and drawing-object lifecycle.

**Non-Goals:**

- Automatically scanning bars or suggesting patterns.
- Computing breakout targets, equal-height tolerances or confidence scores.

## Decisions

1. **Validate at commit time.** Require strictly increasing anchor times. Both outer prices must be strictly above the middle price for a top or strictly below for a bottom. Reject invalid triples without adding history, clearing the preview and retaining the active tool.

2. **Keep only the three anchors.** Derive classification, outline segments and the horizontal neckline ray from the stored anchors on every render. This avoids a second stored geometry source and keeps edits/layouts consistent.

3. **Use shared geometry for drawing and hit testing.** The helper returns the two outline segments and, only for a valid classification, the dashed neckline ray. The renderer adds the inferred label near the right edge. Partial previews draw available outline segments without a classification label; editing a committed pattern into invalid geometry keeps the outline and anchors but omits the ray and label until valid again.

4. **Reuse the existing Patterns group.** Add a menu item and Quick Search action; the drawing remains a regular three-anchor object in Object Tree and layout state.

## Risks / Trade-offs

- [Risk] Without a tolerance, slightly different extrema still classify as a pattern. → Classification only checks which side of the neckline each extremum lies on; equal price is invalid.
- [Risk] An invalid third click can feel like a missed placement. → Keep the pattern tool active, clear the preview, and add no history entry so the user can start the three-click sequence again.
- [Trade-off] No breakout target is calculated. → Keep this tool focused on the visible manual pattern outline and neckline.

## Migration Plan

Add classification and segment geometry, then connect the three-anchor type to preview/commit, renderer, hit testing, menu, Quick Search and layout parsing. Add unit/root tests, README and a minor changeset; verify the Playground and run `pnpm check`. Existing layouts are unchanged because they contain no Double Top/Bottom objects.
