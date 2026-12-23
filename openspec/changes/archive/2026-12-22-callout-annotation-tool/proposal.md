# Proposal

## Why

Text annotations are fixed at their text box, so users cannot keep a label near the edge of a chart while pointing it at a specific price/time. A Callout connects a separate label box to the referenced chart location.

## What Changes

- Add `Callout` to Annotation tools and Quick Search.
- Use two UTC/raw-price anchors: the first is the pointer target, and the second positions the text box. After the second point, open the existing plain-text editor; save a non-empty note to create a connected callout.
- Support text editing from Object Tree, moving/editing either anchor, preview/cancel, undo/redo, layout persistence and symbol/data-source cleanup.
- Update README and add a minor changeset. The package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增 Callout Annotation 工具和两锚点文本框/指向点行为。

## Impact

Affects DrawingType, Annotation menu/icon, text dialog flow, callout geometry, renderer, hit-testing, Object Tree editing, Quick Search, layout validation, chart tests, README and changeset.

## Non-Goals

- Rich text, per-callout background/border/font settings, arrowheads or user templates.
- New public API or dependencies.
