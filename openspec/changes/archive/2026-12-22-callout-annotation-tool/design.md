# Design

## Context

See proposal.md for motivation and the spec delta for visible behavior. Text drawings already have deterministic text layout, a plain-text dialog and Object Tree editing. Callout adds a second anchor and a leader joining a chart target to a separate text box.

## Goals / Non-Goals

**Goals:**

- Reuse the existing plain-text editor and text-box layout.
- Keep the callout target and text-box position independently editable.
- Render and hit-test the same connector and box geometry.

**Non-Goals:**

- Rich text, arrowheads, per-callout style controls or user templates.
- Public API or dependency changes.

## Decisions

1. **Use a two-anchor callout model.** Anchor 1 is the pointer target; anchor 2 is the top-left position of the text box. The box uses existing deterministic text layout dimensions. The leader connects the target to the box edge nearest the target. A one-anchor callout with an implicit offset was rejected because users need direct control over where the label sits.

2. **Reuse TextAnnotationDialog and TextAnnotationLayout.** Add an optional dialog title/field label so plain text can be entered for either Text or Callout. On the Callout's second click, open the dialog but create no object until non-empty text is saved. Cancel/empty closes it, clears pending anchors and returns to Cursor. This keeps both tools' text-entry behavior consistent.

3. **Store Callout as a text-bearing DrawingObject.** Use internal type `callout`, exactly two raw anchors and the existing `text` field. Layout validation accepts non-empty text for `text` and `callout`; Object Tree exposes the existing Edit text action for both. The current history/deep-copy logic already handles anchors and text.

4. **Derive box/leader once.** A callout geometry helper combines the projected target/box anchors with `layoutTextAnnotation`, calculates the nearest box-edge connector, and provides the box bounds. Renderer draws the leader and box using the existing text colors/background; hit-testing accepts the connector, box and both anchor handles. The same geometry supports preview and committed objects.

5. **Keep the tool in Annotation tools.** Add an in-house vector icon, an Annotation menu item and Quick Search command. Do not expose a new public DrawingTool type or dependency; add a minor changeset for the package feature.

## Risks / Trade-offs

- [Risk] A long label can make the box wider than the visible plot. → Reuse the existing maximum-width text layout and clip to the plot.
- [Risk] Clicking inside the box can cause the leader to be short or hidden. → Connect to the nearest edge and keep the two anchor handles distinct/selectable.
- [Trade-off] Callout styling is limited to existing text defaults. → Defer per-callout background, border and font settings.

## Migration Plan

Add the Callout drawing type and geometry helper, then connect two-click placement, text editing, renderer, hit-testing, Object Tree and layout validation. Add tests for preview/cancel, text save, two-anchor editing/history/layout and tool/search registration. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because the package's public API does not change.
