# Proposal

## Why

Geometric shapes currently offers Rectangle only. An ellipse lets users outline a rounded price area or region while keeping the same two-anchor interaction as other chart drawings.

## What Changes

- Add **Ellipse** to the Geometric shapes menu.
- Create the ellipse by dragging between opposite corners; preserve its UTC time and raw-price anchors through chart view and price-scale changes.
- Support preview, selection, handle editing, body movement, lock/hide/delete, Undo/Redo, layout save/load and symbol/data-source cleanup.
- No public API, manifest or dependency change. The package remains `@shiye515/trading-chart`; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: enable Ellipse in Geometric shapes and define its two-anchor drawing behavior and lifecycle.

## Impact

Affects drawing types, Canvas primitive rendering, hit testing, layout validation, shape menu, tests, README and Playground. No published API or package manifest change.

## Non-Goals

- Filled ellipses, circles with fixed radius, freehand drawing or a shape editor.
- Changing the existing Circle icon marker or Rectangle behavior.
