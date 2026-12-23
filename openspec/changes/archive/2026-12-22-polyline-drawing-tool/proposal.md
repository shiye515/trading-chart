# Proposal

## Why

Brush records freehand pointer motion, while existing multi-point patterns have fixed anchor counts. Users also need a precise, editable open path made by placing an arbitrary sequence of vertices.

## What Changes

- Add `Polyline` to the Lines menu and Quick Search, separate from freehand Brush.
- Single clicks add UTC/raw-price vertices; the preview shows the confirmed path plus a segment to the pointer. Double-click, touch double-tap or Enter finishes an open path with at least two distinct vertices. Escape cancels an unfinished path without creating an object or history step.
- Support editing each vertex, moving the whole path, lock/hide/delete, undo/redo, layout persistence and symbol/data-source cleanup.
- Update README and add a minor changeset. The package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增按顶点点击创建、可编辑的开放 Polyline 绘图行为，并与 Brush 自由手绘区分。

## Impact

Affects DrawingType, Lines menu/icon, Quick Search, variable-anchor placement and preview, renderer, hit-testing, Object Tree, layout validation, tests, README and changeset.

## Non-Goals

- Closed polygons, filled shapes, Bézier/spline curves or freehand sampling.
- Changes to public APIs or dependencies.
