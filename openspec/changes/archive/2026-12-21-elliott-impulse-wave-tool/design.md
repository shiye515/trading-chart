# Design

## Context

See proposal and Elliott Impulse Wave delta. The chart already supports generic multi-anchor placement, previews, anchor/body editing, history and layouts, with pattern-specific renderer and hit-test paths.

## Goals / Non-Goals

**Goals:**

- Reuse the multi-anchor drawing lifecycle for six ordered pivots.
- Derive the open path and 0–5 labels from stored anchors for committed objects and previews.
- Keep hit testing aligned with the visible path while preserving per-pivot handles.

**Non-Goals:**

- Elliott rule checks or restrictions on the price shape of wave pivots.
- Automatic wave detection, target prices or configurable label schemes.

## Decisions

1. **Extend generic anchor-count handling.** Add Elliott Impulse Wave to the multi-anchor type set with a count of six; other multi-anchor tools retain their existing counts.

2. **Use chronological timestamps as the only placement constraint.** Require each new anchor time to exceed the previous one. Do not validate price-wave rules; this keeps the drawing a flexible annotation.

3. **Derive lines and labels from anchors.** The renderer and hit test share a geometry helper returning adjacent segments and wave-number labels. Partial previews include only placed anchors plus the current pointer.

4. **Reject invalid placement without history.** If the newest time does not advance, clear the preview and keep the tool active so placement can restart.

## Risks / Trade-offs

- [Risk] Labels can overlap on tightly spaced anchors. → Offset labels a small fixed number of CSS pixels from each pivot; keep all anchors directly editable.
- [Trade-off] The tool does not enforce Elliott price rules. → Allow users to annotate their own wave interpretation; no automatic analysis is implied.

## Migration Plan

Add the six-anchor geometry helper, then wire type handling, renderer, hit testing, layout parsing, Patterns menu and Quick Search. Add unit/root tests, README and minor changeset; verify in the Playground and run `pnpm check`. Existing layouts remain unchanged because they contain no Elliott Impulse Wave objects.
