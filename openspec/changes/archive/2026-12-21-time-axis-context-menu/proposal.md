# Proposal

## Why

The chart already offers Reset chart view and Go to date from its time-scale menu on touch. Right-clicking the time axis still opens the browser menu, leaving mouse users without those chart actions.

## What Changes

- Open the existing Time scale menu at the pointer when the time-axis band is right-clicked.
- Suppress the browser menu only in the time-axis band; preserve price-axis and chart-plot menus.
- Add focused tests, update the chart interaction spec and add a patch changeset for `@shiye515/trading-chart`.
- No component props or package manifest fields change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add time-axis right-click behavior.

## Impact

Affects the overlay canvas context-menu handler, chart tests and the existing time-scale menu. No new dependencies.

## Non-Goals

- Adding new time-axis actions.
- Changing time-axis long-press behavior or price-axis context menus.
- Intercepting context menus outside the chart axes and data plot.
