# Design

## Context

See proposal.md and the spec delta for Price Note behavior. Callout already supports two raw anchors, a label box/leader, plain-text entry and Object Tree editing. Price Label already supplies the primary-axis formatter to the drawing renderer. Price Note combines these existing capabilities while retaining its own object type and always-visible automatic price.

## Goals / Non-Goals

**Goals:**

- Reuse the Callout two-point placement and connector geometry.
- Keep the price value derived from the first anchor and current axis formatter.
- Allow an optional editable note, including an empty note that leaves the price visible.

**Non-Goals:**

- Per-object style controls, rich text, templates or custom price formatting.
- Public API or dependency changes.

## Decisions

1. **Store Price Note as a distinct two-anchor drawing.** Anchor 1 is the target price/time; anchor 2 is the label box's upper-left point. Store the optional note in the drawing text field, including `''` when the user saves without a note. The formatted price is never stored. Reusing `callout` with a price prefix was rejected because layout validation and Object Tree behavior need to distinguish an optional note from a required Callout text.

2. **Reuse the existing label geometry and axis formatter.** Compose the formatted anchor price as the first line and append the custom note on following lines. Use `calloutGeometryFor`/`layoutTextAnnotation` for the same box and nearest-edge connector in renderer and hit-testing. The existing `formatPriceLabel` callback supplies scale mode and effective precision, so price changes update without stale serialized content.

3. **Extend the shared text dialog for optional notes.** Add an `allowEmpty` option, with `false` as the default for Text and Callout. Price Note uses `allowEmpty=true` and a Price Note-specific title/save label; Cancel still discards pending anchors. This avoids a second dialog with different accessibility and focus behavior.

4. **Reuse generic drawing lifecycle.** Add internal type `priceNote`, validate exactly two anchors and a string note that may be empty, expose Object Tree note editing for this type, and use generic history/layout/lock/hide/source cleanup. Moving either handle changes only its corresponding anchor; body movement translates both.

## Risks / Trade-offs

- [Risk] A precision or scale-mode change alters label width. → Recompute displayed price and box geometry on every render/hit-test from the current axis formatter.
- [Risk] Empty custom notes could be mistaken for invalid layout text. → Explicitly accept an empty string only for `priceNote`; Text and Callout keep their non-empty validation.
- [Trade-off] Price Note shares Callout's default visual style and has no independent style controls. → Defer style settings to a separate drawing-style change.

## Migration Plan

Add Price Note type/validation and optional-note dialog behavior, then connect Annotation menu, Quick Search, renderer, hit-testing, Object Tree and two-anchor chart placement. Test price-only and price-plus-note labels, price-format updates, edits, history and layout restore. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because the package API and dependencies do not change; behavior will be verified in the existing unit/integration suite.
