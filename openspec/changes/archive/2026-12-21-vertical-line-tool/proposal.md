# Proposal

## Why

The left drawing toolbar has a Horizontal line but no Vertical line. A time-anchored vertical guide helps mark an event or inspect a bar across the full price pane.

## What Changes

- Add **Vertical line** to the Trend line menu.
- Create it with one click and extend it across the plot at that UTC time.
- Support existing selection, movement, lock/hide/delete, Undo/Redo, layout and symbol/data-source lifecycle behavior.
- No public API, manifest or dependency change. Package remains `@shiye515/trading-chart`; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: list Vertical line in the line menu and define its one-anchor drawing behavior.

## Impact

Affects drawing types, line menu, Canvas rendering, hit testing, layout validation, tests, README and Playground. No published API change.

## Non-Goals

- Vertical rays, time labels, snapping to events or a settings dialog.
- Changing horizontal line or ray behavior.
