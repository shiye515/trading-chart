# Proposal

## Why

Text and Callout require custom text, while traders often need to mark a precise price quickly and see its value without typing. A Price Label provides a persistent, price-formatted tag attached to one chart point.

## What Changes

- Add Price Label to Annotation tools and Quick Search.
- A single click SHALL create a label at one UTC/raw-price anchor, showing the value formatted with the active price-scale mode and chart precision in a compact box linked to an exact point marker; the box and marker move together.
- Support selection, whole-object movement, anchor editing, lock/hide/delete, undo/redo, layout persistence and symbol/data-source cleanup.
- Update README and add a minor changeset. The package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增单锚点 Price Label 绘图行为。

## Impact

Affects DrawingType, Annotation menu/icon, price formatting, renderer, hit-testing, Object Tree, Quick Search, layout validation, tests, README and changeset.

## Non-Goals

- Custom label text, per-label color/background/border settings or a text dialog.
- Changes to public APIs or dependencies.
