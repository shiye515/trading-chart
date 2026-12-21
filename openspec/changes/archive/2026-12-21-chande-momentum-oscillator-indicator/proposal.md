# Proposal

## Why

RSI measures the balance of recent gains and losses but is bounded asymmetrically around 50. Chande Momentum Oscillator (CMO) provides a symmetric signed ratio around zero, making positive and negative momentum easier to compare.

## What Changes

- Add built-in CMO with default length 14.
- Calculate the difference between rolling positive and negative close changes divided by their total; flat windows return zero.
- Display one line in a fixed -100 to 100 pane with zero and ±50 guides.
- Integrate with picker, layouts/templates, README and Playground.
- Package `@shiye515/trading-chart`: no public API or manifest change; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add CMO calculation and signed-pane behavior.

## Impact

Affects built-in calculation/catalog, bounded pane rendering, root/package tests, README and Playground. No new dependencies.

## Non-Goals

- RSI changes, smoothing variants or signal line.
- Alerts, threshold controls or trading strategies.
- Changes to other signed oscillators.
