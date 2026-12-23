# Proposal

## Why

Price Label marks a price but cannot explain why it matters, while Callout text has no automatic price value. Price Note combines the exact anchor price with an optional custom note in a separate label box.

## What Changes

- Add Price Note to Annotation tools and Quick Search.
- Use two UTC/raw-price anchors: the first marks the price and the second positions the label box. The box always shows the formatted anchor price and may also include a custom note.
- After the second point, open a note editor. Saving text or saving an empty note creates a Price Note; Cancel creates no object.
- Support note editing, anchor/body movement, undo/redo, layout persistence and symbol/data-source cleanup.
- Update README and add a minor changeset. The package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增双锚点 Price Note，始终显示锚点价格并允许附加可选说明。

## Impact

Affects DrawingType, Annotation menu/icon, text dialog flow, price formatting, renderer, hit-testing, Object Tree note editing, Quick Search, layout validation, tests, README and changeset.

## Non-Goals

- Custom label colors/background/border/font settings, rich text or templates.
- Public API or dependency changes.
