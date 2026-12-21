# Design

## Context

See `proposal.md` and the component delta. The left toolbar already uses `DrawingToolMenu` groups, and drawing objects share one-anchor/multi-anchor geometry, hit testing, history, object-tree state and layout parsing. Canvas rendering already clips drawings to the price plot.

## Goals / Non-Goals

**Goals:**

- Add four one-anchor marker object types that reuse the existing drawing lifecycle.
- Keep the marker style deterministic across platforms and independent of external assets.
- Allow menu selection, one-click placement, selection/movement and layout persistence.

**Non-Goals:**

- Arbitrary icon files, emojis, user-defined icon sets or per-marker style dialogs.
- Patterns, callouts or other annotation tools.

## Decisions

1. **Represent Star, Flag, Circle and Arrow as distinct `DrawingType` values.** This avoids an extra required `iconId` field and lets Object tree and layout records validate each marker using the existing type field. A generic `icon` type with a nested discriminator was rejected because every object consumer would need a second switch.

2. **Draw the markers from Canvas vector paths at a fixed 18 CSS pixel footprint.** This avoids platform-dependent emoji fonts, external SVG/image loading and cross-origin taint; externally loaded images were rejected for determinism and dependency reasons.

3. **Place a marker immediately on one plot click.** The selected menu item determines the marker type; no preview or dialog is needed. Existing Stay in drawing mode decides whether the tool remains active after placement. This matches the one-anchor nature of a marker and avoids a second confirm gesture.

4. **Use the existing drawing object state.** Each marker stores one UTC time/raw-price anchor and default drawing style. Reuse object selection, body movement, lock/hide/delete, history, layout serialization and source-change cleanup. Marker body hit testing uses a bounded pixel radius around the vector shape.

No isolated scratch project was used. Marker shape, hit testing and placement will be checked with unit tests and the local Playground.

## Risks / Trade-offs

- [Risk] Small markers can be difficult to select. → Keep the rendered shape near 18 CSS pixels and use a slightly larger hit target.
- [Risk] A marker type is unknown to older package versions loading a newer layout. → New versions continue loading existing layouts; old clients may reject layouts containing new marker types, as with other additive drawing types.
- [Trade-off] Fixed vector shapes offer less customization than images. → The menu stays deterministic and dependency-free; style customization can be a separate feature.

## Migration Plan

No public API or dependency changes. Enable the Icons menu, add marker rendering and layout validation, document the four marker types and add a minor changeset. Existing layouts need no migration; rollback can disable the menu entries while preserving stored marker records.
