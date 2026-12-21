# Design

## Context

See proposal.md for motivation and spec.md for observable behavior. The chart receives pointer input through one overlay canvas and uses a ref-based draw loop. Its price transform already supports regular, percent, indexed-100 and log modes; indicator panes share the same horizontal time viewport. The left toolbar and object tree currently exist as component shells, but no drawing data model exists.

## Goals / Non-Goals

**Goals:** Keep drawings in domain coordinates so they stay attached to bars across resize, panning, interval and scale changes. Separate the active drawing tool from the selection cursor. Keep object changes local to one symbol/feed instance.

**Non-Goals:** Shared user storage, undo history, drawing templates, scriptable geometry or drawing interaction in indicator subpanes.

## Decisions

### Object model and ownership

Represent a drawing as `{ id, type, anchors, style, locked, hidden }`. Anchors store UTC time and raw price, not canvas pixels or transformed prices. Rectangle has two opposite corners; horizontal uses one price anchor; trend and ray use two anchors. Tool selection, preview and objects live in one per-chart drawing store. Feed/symbol identity changes clear it; interval/style/theme changes preserve it.

Alternative: keep pixel endpoints and patch them on every viewport update. Chosen domain anchors because viewport, DPR, interval, left/right scale and log mapping can then be recomputed by one transform rather than mutating each object.

### Pointer mapping and rendering

Map overlay pointer x to a fractional bar index using the existing viewport transform, interpolate the adjacent UTC timestamps, and extrapolate the nearest interval step in right-side blank space. Map y through the active `PriceScale` inverse to raw price. Store raw values even when the visible axis uses percent/log/Heikin Ashi; redraw through the same current transform. Clip objects to the price pane. Indicator panes remain panning/crosshair surfaces, not drawing surfaces.

Create line/ray/rectangle with a two-anchor preview committed on the second click; a horizontal line commits on one click. Escape discards a preview. Cursor mode hit-tests visible anchors before object bodies in pixel space. Endpoint drag changes one anchor; body drag applies the same time and raw-price delta to all anchors. Delete removes selection. Hidden objects do not hit-test; locked objects remain selectable but do not move.

Alternative: create canvas objects as DOM/SVG nodes. Chosen the existing Canvas renderer to avoid per-frame DOM changes on high-candle charts and keep drawing z-order in the same frame. This means drawing focus and handles are painted; accessible selection actions are also exposed in the object tree.

### OHLC magnet and toolbar

For an anchor within 8 CSS pixels vertically of an OHLC value on the nearest bar, magnet mode substitutes the closest raw price. Otherwise retain the inverse-mapped pointer price. Use the existing toolbar buttons for selection, magnet, lock/hide/clear-all and existing tool groups; a shared anchored radio menu selects Trend line, Horizontal line, Ray or Rectangle. Do not add 4 permanent rows that would overflow the 52px toolbar.

Alternative: create separate permanent buttons for every primitive. Chosen one grouped menu to preserve current toolbar width and show the selected primitive in the trigger tooltip/pressed state. Use the shared Menu primitive, not a new popup or menu dependency.

### Object tree

Render objects in creation order. Selecting a row selects the canvas object. Row controls call the same lock, hide and remove actions as the toolbar and object handles; one state source prevents UI divergence. Clear-all removes every object in one state update.

## Risks / Trade-offs

- An anchor may be outside loaded history → extrapolate only at the newest right edge; earlier history loads when the pointer reaches the feed's left edge, and otherwise clip off-screen objects without changing stored values.
- Log mapping is undefined for non-positive prices → `PriceScale` rejects the invalid anchor, keep preview unset, and leave the rest of the drawing visible.
- Dense overlapping objects can be hard to hit → test endpoints before bodies and use a small CSS-pixel tolerance; keep exact geometry in domain units.
- Custom colors/widths and object persistence are not included → use theme-derived defaults and per-instance memory until later settings/storage changes.
- This change was planned from the existing pointer, scale and toolbar source; no drawing algorithm has been run in a scratch browser yet. The implementation tasks include deterministic coordinate and pointer tests plus a browser walk-through.

## Migration Plan

Existing charts start in Cursor mode with an empty drawing store, preserving current behavior. First-batch controls become active; later-phase tools remain disabled. No public API or data migration is required. The published UI behavior ships as a minor changeset.
