# Proposal

## Why

The drawing toolbar includes Fibonacci Arcs, Circles and Spiral, but still lacks Fibonacci Wedge, which projects a widening set of Fibonacci arc levels from a two-point trend direction.

## What Changes

- Add `Fibonacci Wedge` to the drawing toolbar and Quick Search.
- Use two UTC/raw-price anchors to define the origin and trend direction; project the default eleven Fibonacci arc levels from that origin, with trend boundaries and a translucent wedge region.
- Support preview/cancel, selection, anchor editing, movement, history, layout persistence and symbol/data-source cleanup.
- Update README and add a minor changeset. The package remains `@shiye515/trading-chart`; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增 Fibonacci Wedge 的两锚点投影、绘图入口与对象生命周期行为。

## Impact

Affects drawing type, toolbar icon/button, wedge geometry, renderer, hit-testing, Quick Search, Object Tree, layout validation, chart tests, README and changeset.

## Non-Goals

- Per-level ratio/color/visibility editor, saved templates or configurable fills.
- Fibonacci Arcs/Circles/Spiral behavior, public API or dependency changes.
