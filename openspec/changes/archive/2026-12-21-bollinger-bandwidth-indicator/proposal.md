# Proposal

## Why

Bollinger Bands show absolute price envelopes, but traders also compare their width over time as a measure of volatility expansion and contraction. Bollinger Bandwidth expresses band width relative to the middle band as a percentage.

## What Changes

- Add Bollinger Bandwidth with Length 20 and Deviation 2 defaults.
- Calculate `100 × (upperBand - lowerBand) / middleBand` using population deviation.
- Display one line in a separate pane with a zero baseline; leave zero-middle or invalid windows blank.
- Update catalog, README, Playground and tests.
- Package `@shiye515/trading-chart`: adds a built-in study, with no props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Bollinger Bandwidth calculation and pane behavior.

## Impact

Affects the built-in registry/calculation, renderer, root/package tests, README and Playground. No dependencies added.

## Non-Goals

- Changing existing Bollinger Bands or %B behavior.
- Adding signal lines, alerts or trading strategies.
- Clamping bandwidth values.
