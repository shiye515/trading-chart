# Proposal

## Why

Simple moving averages respond slowly to recent price changes. Hull Moving Average (HMA) reduces lag by combining weighted moving averages at multiple lengths while retaining a smooth price overlay.

## What Changes

- Add built-in HMA with a default length of 9 and define integer rounding for half/root lengths.
- Calculate the HMA stages using weighted averages that give more weight to recent closes; invalid windows and warm-up produce gaps.
- Integrate with picker, layouts/templates, README and Playground.
- Package: `@shiye515/trading-chart`; no public props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add HMA calculation and price-overlay behavior to built-in indicators.

## Impact

Affects indicator calculation/catalog, root and package tests, README and Playground. No new dependencies.

## Non-Goals

- HMA bands or signal outputs.
- Changing SMA, EMA or VWMA behavior.
- Alerts, crossovers or trading strategies.
