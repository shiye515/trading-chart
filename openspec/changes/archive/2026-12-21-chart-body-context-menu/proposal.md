# Proposal

## Why

Right-clicking the chart body currently shows the browser menu, while the price axis has its own chart menu. Users need quick access to chart actions at the clicked plot location.

## What Changes

- Add an accessible, viewport-clamped context menu for right-clicks in the price or indicator plot.
- Expose existing actions: reset view, start Text placement, open Object Tree or Settings, toggle drawing visibility and remove drawings.
- Preserve the price-axis menu and add a patch changeset for `@shiye515/trading-chart`; no new props or manifest fields.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add chart-body context menu and action behavior.

## Impact

Affects the chart pointer handler, context-menu component, root/menu tests and documentation. No new dependencies.

## Non-Goals

- Alerts or server-backed commands.
- Replacing price-axis or other toolbar menus.
- Actions beyond features already implemented by the chart.
