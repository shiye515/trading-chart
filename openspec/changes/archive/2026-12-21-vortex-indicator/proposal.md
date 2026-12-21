# Proposal

## Why

ADX measures trend strength but does not directly show bullish versus bearish directional movement. Vortex Indicator complements it with paired positive and negative movement ratios measured against true range.

## What Changes

- Add Vortex Indicator with a default period of 14.
- Calculate positive/negative vortex movement and true range over complete windows; normalize each movement sum by the same true-range sum.
- Show +VI and −VI as two lines in a separate pane with a 1.0 reference guide.
- Leave outputs blank until a complete period of movement values is available; reset after invalid OHLC.
- Package `@shiye515/trading-chart`: add a built-in study, with no props or manifest changes; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Vortex calculation and pane behavior.

## Impact

Affects indicator calculation/catalog, renderer, root/package tests, README and Playground. No new dependencies.

## Non-Goals

- A trend-strength composite or crossover alerts.
- Custom thresholds or smoothing.
- Changes to ADX or other true-range studies.
