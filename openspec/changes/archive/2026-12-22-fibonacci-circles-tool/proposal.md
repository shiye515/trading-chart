# Proposal

## Why

Fibonacci Arcs is implemented, but the drawing toolbar still lacks Fibonacci Circles, a distinct tool that draws full circular zones around a selected swing origin.

## What Changes

- Add `Fibonacci Circles` to the Fibonacci toolbar tools and Quick Search.
- Use two UTC/raw-price anchors: the first is the circle center and the second calibrates the base screen-space radius. Draw full circles at the 11 default ratios 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236 and 4.618, with ratio and baseline-intersection price labels.
- Support preview, editing, movement, hit testing, history, layout persistence and symbol/data-source cleanup.
- Update README and add a minor changeset for `@shiye515/trading-chart`; no public prop/type, manifest field or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`：新增 Fibonacci Circles 绘图与生命周期行为。

## Impact

Affects toolbar, drawing type, circle geometry, renderer, hit-testing, Quick Search, Object Tree, layout/history, tests, README and changeset.

## Non-Goals

- User-editable ratios or saved Fibonacci level templates.
- Fibonacci Spiral, Wedge, other Gann tools or public DrawingTool types.
