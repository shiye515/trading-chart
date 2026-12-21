# Proposal

## Why

The built-in study set lacks Chaikin Volatility, a classic indicator that measures the percentage change in an EMA of the high-low range.

## What Changes

- Add Chaikin Volatility with 10-bar range EMA and 10-bar rate-of-change defaults.
- Render a separate signed pane with a zero baseline and handle invalid or zero-reference windows safely.
- Update the built-in catalog, README, tests and a minor changeset.
- Package `@shiye515/trading-chart`: no manifest fields or component props change; the exported built-in catalog gains a new study id.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Chaikin Volatility calculation and pane behavior.

## Impact

Affects built-in indicator calculation, registry, pane scale, picker/root/package tests and documentation. No new dependencies.

## Non-Goals

- Alerting or volatility regime classification.
- Alternative range sources or smoothing formulas.
- Changes to Chaikin Oscillator or Chaikin Money Flow.
