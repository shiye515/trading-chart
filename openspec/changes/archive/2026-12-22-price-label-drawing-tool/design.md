# Design

## Context

See proposal.md and the spec delta for the Price Label behavior. The chart renderer already has a private formatter for primary price-axis labels, including scale mode, explicit/symbol precision, tick-step precision and percent suffixes. The drawing renderer receives the active scale and effective precision, but does not currently own the full axis-formatting context.

## Goals / Non-Goals

**Goals:**

- Keep the label value identical to the corresponding primary axis label.
- Store one UTC/raw-price anchor and derive the box, marker and connector from it.
- Reuse generic drawing selection, movement, history and layout persistence.

**Non-Goals:**

- Custom text or per-label style controls.
- A separate public API or dependency.

## Decisions

1. **Use one anchor and one-click placement.** Add internal `priceLabel` DrawingType; one click commits the anchor. The value is derived from that raw-price anchor and never stored as editable text. Multi-click placement and a text dialog were rejected because the tool's purpose is to show the chosen price immediately.

2. **Reuse primary-axis formatting through an internal renderer callback.** Pass a `formatPriceLabel(price)` callback from the chart renderer to the drawing renderer, backed by the existing `priceLabel(scene, price)` function. Extracting a new shared formatter was considered, but passing the callback avoids moving scale/tick formatting into a new module and guarantees labels match the axis without duplicating rules.

3. **Derive label geometry from the screen anchor and formatted value.** A geometry helper measures the compact box, positions it to the anchor's right when there is room and to the left near the right plot edge, clamps it vertically within the plot, and returns a short connector plus the exact point marker. Renderer and hit-testing use this same geometry. The label box does not get a separate stored anchor.

4. **Use generic drawing lifecycle.** Layout accepts exactly one anchor and no stored text; Object Tree names the type but does not offer text editing. Existing body movement and anchor editing move the single point; lock/hide/delete, history, layout and source cleanup remain generic.

## Risks / Trade-offs

- [Risk] A label can overlap nearby objects. → Keep the box compact and place it on the side with more horizontal room; defer manual box repositioning.
- [Risk] Axis formatting changes could diverge from labels. → Call the exact primary-axis formatter instead of reimplementing precision or scale-mode rules.
- [Trade-off] Users cannot change label wording or colors. → Defer text and style controls to a later drawing-style change.

## Migration Plan

Add the label geometry and formatting tests, then connect the internal drawing type to the Annotation menu, Quick Search, renderer, hit-testing, Object Tree and layout parser. Add chart tests for one-click placement, formatting changes, movement/history and layout restore. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because the package API and dependencies do not change; behavior will be verified through the existing unit/integration suite.
