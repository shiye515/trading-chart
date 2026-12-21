# Design

## Context

See `proposal.md` and the Ellipse component delta. The drawing model stores two UTC/raw-price anchors; Rectangle already uses opposite corners and shares the existing preview, handle, body movement, layout and history mechanisms.

## Goals / Non-Goals

**Goals:**

- Add an unfilled Ellipse with the same two-corner data model and edit lifecycle as Rectangle.
- Make both its bounding box and selection geometry correct after viewport or price-scale changes.

**Non-Goals:**

- Fill color, fixed-radius Circle behavior, freehand paths or a shape properties dialog.
- Changes to the Circle icon marker.

## Decisions

1. **Reuse two opposite-corner anchors.** The anchors define the ellipse's bounding box, so interval and price-scale changes keep the drawing attached to market coordinates. A center-plus-radius model was rejected because it would diverge from Rectangle's drag/edit convention and require special layout validation.

2. **Draw with the Canvas ellipse primitive.** Calculate the midpoint and half-width/half-height from the two projected anchor points, then stroke without filling. Bezier approximation was rejected because Canvas already defines ellipse geometry and supports the existing clip/transform path.

3. **Hit-test the ellipse equation.** Normalize a pointer against the projected radii and accept its interior or a tolerance around the outline. Bounding-box-only selection was rejected because it would make empty corners clickable. Degenerate radii skip body hits; anchor handles remain independently selectable.

4. **Extend existing drawing and layout types.** `ellipse` uses the default two-anchor validation and existing drawing lifecycle. No extra style fields or public API are needed. A new React shape subsystem was rejected as unnecessary for one primitive.

No dependencies or separate sample consumer are required. Verification will use unit tests and the repository Playground; the public package remains covered by the existing package suite, not a separate downstream consumer project.

## Risks / Trade-offs

- [Risk] A very thin ellipse can be hard to hit. → Keep the existing hit tolerance around the rendered outline.
- [Risk] The fake Canvas context does not implement Canvas ellipse by default. → Add a recording stub so renderer tests assert ellipse calls explicitly.
- [Trade-off] An unfilled outline provides less visual emphasis than a filled shape. → Keep it visually consistent with Rectangle's outline style.

## Migration Plan

Add the Ellipse drawing type, renderer, hit testing, Geometric shapes menu entry, layout tests, docs and a minor changeset. Existing layouts and drawing objects need no migration.
