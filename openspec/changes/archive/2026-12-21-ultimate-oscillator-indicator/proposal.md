# Proposal

## Why

Existing bounded oscillators use a single lookback window, while market pressure can differ across short, medium and long periods. Ultimate Oscillator combines three buying-pressure ratios to reduce sensitivity to any one timeframe.

## What Changes

- Add built-in Ultimate Oscillator with default lengths 7, 14 and 28 and weights 4/2/1.
- Calculate buying pressure and true range from current and previous bars; define first-bar, flat-denominator and invalid-window behavior.
- Display the oscillator in a fixed 0–100 pane with 30/70 guides.
- Integrate with picker, layouts/templates, README and Playground.
- Package `@shiye515/trading-chart`: no public props or manifest changes; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Ultimate Oscillator calculation and pane behavior.

## Impact

Affects indicator calculation/catalog, bounded-pane renderer, root/package tests, README and Playground. No new dependencies.

## Non-Goals

- Custom weights or periods beyond the three inputs.
- Alerts, crossovers or trading strategies.
- Changes to existing oscillators.
