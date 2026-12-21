# Proposal

## Why

Ray extends a selected direction only to the right edge, while users sometimes need to see the same price/time trend projected across both sides of the plot. Extended line fills this gap with the same two-point placement and editing model as Trend line.

## What Changes

- Add **Extended line** to the Trend line menu.
- Use two UTC time/raw-price anchors to draw the line through both anchors and extend it to both visible plot edges.
- Reuse existing preview, selection, endpoint/body editing, lock/hide/delete, Undo/Redo, layout and symbol/data-source lifecycle behavior.
- No public API, manifest or dependency change. Package remains `@shiye515/trading-chart`; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: list Extended line in the line menu and define its two-anchor projection behavior.

## Impact

Affects drawing types, line menu, Canvas rendering, hit testing, layout validation, tests, README and Playground. No published API change.

## Non-Goals

- Changing Trend line, Ray, Horizontal line, Vertical line or Cross line behavior.
- Adding arrowheads, labels, snapping or line-style settings.
