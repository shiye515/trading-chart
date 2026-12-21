# Proposal

## Why

The indicator collection has bounded oscillators and trend overlays but no study that measures how recently price reached its rolling high or low. Aroon Up/Down adds this time-since-extreme view to the chart.

## What Changes

- Add Aroon Up and Aroon Down lines with a default lookback of 25 bars.
- Display both on a fixed 0–100 separate pane with 30/70 reference guides.
- Define inclusive window size and most-recent tie handling; invalid windows remain blank.
- Integrate with picker, layouts/templates, README and Playground; add a minor changeset.
- No public API or manifest changes for `@shiye515/trading-chart`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register Aroon calculation and separate-pane behavior.

## Impact

Affects built-in calculation/catalog, oscillator pane rendering, root/package tests, README and Playground. No new dependencies.

## Non-Goals

- Aroon oscillator (Up minus Down).
- Alerts, signals or trading strategies.
- Changes to existing oscillator scales or guide levels.
