# Proposal

## Why

Accumulation/Distribution Line and Chaikin Oscillator track cumulative money flow and its EMA change, but the indicator set lacks a bounded rolling measure of buying versus selling pressure. Chaikin Money Flow (CMF) fills that gap with a finite-period volume-weighted flow ratio.

## What Changes

- Add built-in Chaikin Money Flow, default period 20, with a separate signed oscillator pane and zero baseline.
- Calculate close-location money-flow volume over a rolling window divided by its volume sum; define flat ranges, invalid inputs, zero volume and warm-up behavior.
- Integrate with picker, layouts/templates, README and Playground.
- Package: `@shiye515/trading-chart`; published manifest and public component API do not change. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add CMF calculation and pane behavior to built-in indicators.

## Impact

Affects indicator calculation/catalog, signed-pane rendering, root/package tests, README and Playground. No new dependencies.

## Non-Goals

- Changing ADL or Chaikin Oscillator.
- Alternate flow sources, signal crossovers, alerts or trading strategies.
- Percent formatting or a fixed oscillator axis; CMF uses a data-scaled signed axis that includes zero.
