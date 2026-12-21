# Proposal

## Why

The chart includes several momentum oscillators but lacks a simple histogram of short-term versus long-term median-price movement. Awesome Oscillator displays the difference between a fast and slow median-price average around a zero baseline.

## What Changes

- Add Awesome Oscillator with Fast 5 and Slow 34 defaults.
- Calculate simple moving averages of median price `(high + low) / 2` and subtract the slow average from the fast average.
- Render one zero-centered histogram in a separate pane; invalid OHLC windows remain blank and recover after both averages warm up.
- Package `@shiye515/trading-chart`: adds a built-in study, with no props or manifest changes; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add AO calculation and pane behavior.

## Impact

Affects built-in calculation/catalog, histogram renderer usage, root/package tests, README and Playground. No new dependencies.

## Non-Goals

- Direction-based histogram recoloring, signals or alerts.
- Changes to existing moving averages or chart styles.
- Custom sources beyond median price.
