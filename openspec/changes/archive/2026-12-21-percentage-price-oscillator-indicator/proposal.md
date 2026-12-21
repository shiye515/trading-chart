# Proposal

## Why

MACD reports the absolute difference between fast and slow EMAs, so its magnitude depends on the instrument's price level. Percentage Price Oscillator (PPO) expresses the same relationship relative to the slow EMA, making momentum values comparable across price scales.

## What Changes

- Add built-in PPO with fast/slow/signal EMA defaults of 12/26/9.
- Render PPO, signal and histogram in a separate signed pane with a zero baseline.
- Define warm-up, invalid close recovery, zero slow-EMA handling and finite-output behavior.
- Integrate with picker, layouts/templates, README and Playground.
- Package: `@shiye515/trading-chart`; no public props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add PPO calculation and pane behavior to built-in indicators.

## Impact

Affects indicator calculation/catalog, root and package tests, README and Playground. Reuses existing EMA calculation; no new dependencies.

## Non-Goals

- Changing MACD or adding percentage axis formatting.
- Crossovers, alerts, scanning or trading strategies.
- Fixed bounds or guide levels beyond zero.
