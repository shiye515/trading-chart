# Proposal

## Why

Line drawings can now change color and width, but their strokes are always solid. Traders need dashed and dotted lines to distinguish primary levels from secondary projections and references.

## What Changes

- Extend the Object Tree line-style editor with Solid, Dashed and Dotted patterns for the existing supported Line tools.
- Persist the selected pattern with color and width, include it in Undo/Redo and layouts, and render it on each supported line path. New drawings default to Solid; older layouts without a pattern load as Solid.
- Update README and add a minor changeset. The package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：扩展线类绘图对象的样式设置，支持实线、虚线和点线。

## Impact

Affects `DrawingStyle`, line renderer paths, layout validation, Object Tree line-style editor, tests, README and changeset.

## Non-Goals

- Changing patterns for Brush, Highlighter, markers, shapes, positions or annotations.
- Opacity, fill, arrowhead settings or public API changes.
