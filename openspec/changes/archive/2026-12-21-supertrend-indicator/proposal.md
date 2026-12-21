# Proposal

## Why

The chart has moving averages and Parabolic SAR, but lacks an ATR-based trailing trend line that switches sides when price crosses its band. Supertrend adds a volatility-adjusted trend overlay with a clear direction change.

## What Changes

- Add built-in Supertrend with ATR length 10 and multiplier 3 defaults.
- Render the active trailing band as a price-overlay line; define initial direction, band trailing, reversal and invalid-data recovery.
- Integrate with picker, settings, legend, layouts/templates, README and Playground.
- No public API or manifest changes; add a minor changeset for `@shiye515/trading-chart`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register Supertrend calculation and overlay behavior.

## Impact

Affects built-in calculations/catalog, overlay/root/package tests, README and Playground. No new dependency or public props.

## Non-Goals

- Separate trend-state plot, alerts, or trading strategies.
- Alternate ATR smoothing or price sources.
- Changes to ATR or Parabolic SAR calculations.
