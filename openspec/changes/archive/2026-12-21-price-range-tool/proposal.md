# Proposal

## Why

The Prediction and measurement tools control is disabled even though the chart already has the drawing lifecycle needed for a persistent, anchored range. Price range adds a saved comparison box and statistics that complement the temporary Measure overlay.

## What Changes

- Enable a Prediction and measurement tools menu with a Price range tool.
- Dragging across the price plot creates a persistent two-anchor range with a translucent rectangle and a label showing signed price change, percentage change, bars crossed and elapsed time.
- Reuse existing drawing selection, movement, lock/hide/remove, Undo/Redo and chart layout behavior; ranges clear when the symbol or data source changes.
- No public API, manifest or dependency changes; add a minor changeset for the published chart behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: enable Price range and define its persistent statistics, editing and lifecycle behavior.

## Impact

Affects the left toolbar menu, drawing types, layout validation, Canvas rendering and hit testing, root pointer handling, tests, README and Playground.

## Non-Goals

- Changing the existing temporary Measure tool.
- Long/Short Position, Date Range or other Prediction and measurement tools.
- Editable statistics, custom colors or new public APIs.
