# Proposal

## Why

The chart includes momentum oscillators based on direct EMA differences and single-step price changes, but not a multi-smoothed rate-of-change study. TRIX uses three EMA stages to filter short-term fluctuations and reports the percentage change of the final EMA.

## What Changes

- Add built-in TRIX with EMA length 18 and signal length 9 by default.
- Render TRIX and its signal line in a separate signed pane with zero baseline.
- Define triple-EMA warm-up, invalid close recovery, zero prior EMA handling and finite output behavior.
- Integrate with picker, layouts/templates, README and Playground.
- Package: `@shiye515/trading-chart`; no public props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add TRIX calculation and pane behavior to built-in indicators.

## Impact

Affects indicator calculation/catalog, renderer, root and package tests, README and Playground. No new dependencies.

## Non-Goals

- Signal histogram, alerts or trade strategies.
- Changing EMA, ROC, MACD or PPO.
- Fixed bounds or threshold guides beyond zero.
