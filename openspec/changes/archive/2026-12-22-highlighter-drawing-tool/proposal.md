# Proposal

## Why

Brush provides a narrow freehand stroke, but users also need a broad translucent mark that can highlight price/time regions while keeping the underlying chart readable.

## What Changes

- Add `Highlighter` beside Brush in Annotation tools and Quick Search.
- Reuse freehand mouse/touch path capture and layout/history lifecycle, but render a wide translucent stroke using the current drawing color.
- Support preview/cancel, whole-stroke movement, undo/redo, layout persistence and symbol/data-source cleanup.
- Update README and add a minor changeset. The package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增 Highlighter Annotation tool and translucent freehand drawing behavior.

## Impact

Affects DrawingType, Annotation menu/icon, pointer gesture handling, renderer, hit-testing, Quick Search, Object Tree, layout validation, tests, README and changeset.

## Non-Goals

- Erasing, pressure-sensitive stylus input, per-point editing or custom transparency controls.
- Changes to Brush behavior, public API or dependencies.
