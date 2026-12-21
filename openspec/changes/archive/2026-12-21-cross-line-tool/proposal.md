# Proposal

## Why

The drawing menu has separate Horizontal line and Vertical line tools, but no persistent guide at the intersection of a chosen price and time. A Cross line marks both coordinates with one drawing and remains visible as the chart moves.

## What Changes

- Add **Cross line** to the Trend line menu.
- Create both a full-plot horizontal price guide and full-plot vertical UTC-time guide with one click.
- Store one time/raw-price anchor and reuse existing selection, movement, lock/hide/delete, Undo/Redo, layout and symbol/data-source lifecycle behavior.
- No public API, manifest or dependency changes. Package remains `@shiye515/trading-chart`; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: list Cross line in the line menu and define its one-anchor drawing behavior.

## Impact

Affects drawing types, line menu, Canvas rendering, hit testing, layout validation, tests, README and Playground. No published API change.

## Non-Goals

- Changing the transient crosshair, adding a separate crosshair property, or snapping to events.
- Changing existing Horizontal line or Vertical line behavior.
