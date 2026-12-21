# Proposal

## Why

Trend line, Ray and Extended line describe one boundary, while users also need to mark a bounded price channel with parallel upper and lower edges. Parallel Channel provides a reusable way to inspect a trend corridor across time.

## What Changes

- Add **Parallel Channel** to Geometric shapes.
- Use three UTC time/raw-price anchors: two define the baseline segment, and the third defines the perpendicular offset for the parallel boundary.
- Render a translucent channel band and parallel boundaries; allow editing any anchor and moving the whole channel.
- Reuse current object selection, lock/hide/delete, Undo/Redo, layout and symbol/data-source lifecycle.
- No public API, manifest or dependency changes. Package remains `@shiye515/trading-chart`; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: enable Parallel Channel in Geometric shapes and define its three-anchor interaction and lifecycle.

## Impact

Affects drawing types, menu, channel geometry/calculation, Canvas renderer, hit testing, layout validation, chart interaction, tests, README and Playground. No published API change.

## Non-Goals

- User-configurable extension length, alerts, account metrics or indicator-based channel calculation.
- Changing Rectangle, Ellipse, Trend line, Ray or Extended line behavior.
