# Proposal

## Why

The chart currently always paints both horizontal price guides and vertical time guides. Traders may want to remove one or both sets to reduce visual clutter while keeping the grid lines that help read price or time.

## What Changes

- Add independent `Show horizontal grid lines` and `Show vertical grid lines` controls to Settings > Appearance, both defaulting to on.
- Persist both preferences in chart layouts; layouts created before these fields load with both directions enabled.
- Skip only the selected grid guide direction; keep axes, data, indicator panes, viewport and price scaling unchanged.
- Package `@shiye515/trading-chart`: no public API or manifest changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: independently control horizontal and vertical chart grid-line visibility.

## Impact

Affects Appearance settings, main canvas grid rendering, layout serialization/backward-compatible parsing, tests and README. No dependency, package API or changeset change is required.

## Non-Goals

- Changing grid colors, dash pattern, tick generation or indicator-pane guide lines.
- Changing the existing default grid appearance or chart viewport.
