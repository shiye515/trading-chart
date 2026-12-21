# Proposal

## Why

The built-in catalog includes RSI and Stochastic Oscillator but not Stochastic RSI, a common bounded momentum study that applies a stochastic range to RSI values.

## What Changes

- Add Stochastic RSI with RSI length 14, stochastic length 14, %K smoothing 3 and %D smoothing 3 defaults.
- Render %K and %D in a separate 0–100 pane with 20/80 reference guides.
- Add catalog, picker, tests, README entry and a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Stochastic RSI calculation and pane behavior.

## Impact

Affects built-in calculations, registry, renderer pane scale, picker/root/package tests and documentation. No new dependencies or props.

## Non-Goals

- Alerting or divergence detection.
- User-selectable RSI source or alternative smoothing methods.
- Changes to the existing RSI and Stochastic Oscillator studies.
