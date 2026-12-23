# Proposal

## Why

The Annotation tools menu currently provides Text but no freehand path. A Brush lets users mark irregular price/time patterns directly on the chart with mouse or touch.

## What Changes

- Add `Brush` to the Annotation tools menu and Quick Search.
- Record a freehand stroke as UTC/raw-price samples while the pointer is pressed; commit on release and cancel on Escape.
- Render and hit-test the sampled path, support whole-stroke movement, undo/redo and layout persistence, and clear it on symbol/data-source changes.
- Update README and add a minor changeset. The package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增 Brush 自由手绘对象和 Annotation 工具入口。

## Impact

Affects drawing type, Annotation menu/icon, pointer sampling, stroke geometry, renderer, hit-testing, Quick Search, Object Tree, layout validation, chart tests, README and changeset.

## Non-Goals

- Highlighter transparency, eraser, pressure-sensitive stylus, Bézier editing or per-point handles.
- New public drawing API or dependencies.
