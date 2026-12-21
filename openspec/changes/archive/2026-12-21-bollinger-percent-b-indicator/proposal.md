# Proposal

## Why

The chart already provides Bollinger Bands but does not provide the normalized close position within those bands. %B expresses this position with reference levels that can be compared across symbols and periods.

## What Changes

- Add Bollinger %B with defaults: Length 20 and Deviation 2.
- Calculate `(close - lowerBand) / (upperBand - lowerBand)` from population-standard-deviation bands.
- Use 0.5 when a complete window has a zero-width band; return null for invalid inputs or unsafe arithmetic.
- Show a single line in a synchronized pane with 0 and 1 reference guides, preserving values outside that range.
- Package `@shiye515/trading-chart`: adds one built-in indicator; no props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Bollinger %B calculation and pane behavior.

## Impact

Affects built-in calculation/catalog, pane renderer, root/package tests, README and Playground. No new dependencies.

## Non-Goals

- Modifying existing Bollinger Bands behavior.
- Adding a signal line, histogram, alerts or strategy.
- Clamping %B to 0–1.
