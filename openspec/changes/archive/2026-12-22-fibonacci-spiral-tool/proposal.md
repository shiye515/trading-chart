# Proposal

## Why

Fibonacci Circles and Arcs provide circular and semicircular projections, but the Fibonacci tool group still lacks a spiral for following expanding time/price cycles from a central anchor.

## What Changes

- Add `Fibonacci Spiral` to the drawing toolbar and Quick Search.
- Use two UTC/raw-price anchors: the first sets the center and the second sets the initial radius and orientation. Draw a clockwise logarithmic spiral that expands by the golden ratio per quarter-turn, and recompute it from the current chart mapping.
- Support preview/cancel, selection, anchor editing, movement, history, layout persistence and symbol/data-source cleanup.
- Add a minor changeset and update README. The npm package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增 Fibonacci Spiral 的双锚点几何、绘图入口和对象生命周期行为。

## Impact

Affects drawing type, toolbar icon/button, geometry, renderer, hit-testing, Quick Search, Object Tree, layout validation, chart tests, README and changeset.

## Non-Goals

- Adjustable growth ratio, turn count, line style or saved templates.
- Fibonacci Circles/Arcs changes, a new public drawing type, package API or dependency.
