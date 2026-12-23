# Proposal

## Why

Line drawing objects already store color and width, but users cannot change them after placement. Editing these values from Object Tree lets traders emphasize lines and distinguish overlapping paths without recreating drawings.

## What Changes

- Add a Settings action in Object Tree for line-based drawings: Trend line, Arrow line, Polyline, Curve, Double Curve, Horizontal line/Ray, Vertical line, Cross line, Extended line and Ray.
- The editor changes line color and width from 0.5–8 CSS pixels. Save updates the selected object; Cancel leaves it unchanged. Changes support Undo/Redo and layout persistence.
- Brush, Highlighter, markers, shapes, positions, price labels and annotations stay outside this first editor.
- Update README and add a minor changeset. The package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：为线类绘图对象新增颜色与线宽编辑行为。

## Impact

Affects Object Tree, the line-style editor, TradingChart drawing updates/history, line rendering, tests, README and changeset.

## Non-Goals

- Dashed/dotted style, opacity, fill, arrowhead settings or styling non-line tools.
- Changes to public APIs or dependencies.
