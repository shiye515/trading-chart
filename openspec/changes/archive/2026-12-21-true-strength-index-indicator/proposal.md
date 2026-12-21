# Proposal

## Why

Momentum indicators can oscillate around zero, but the chart lacks a bounded measure of momentum persistence. True Strength Index (TSI) smooths price momentum and its absolute magnitude twice, then compares the two to show direction and strength.

## What Changes

- Add TSI with long EMA 25, short EMA 13 and signal EMA 7 defaults.
- Display TSI and signal in a separate pane with a fixed −100 to 100 scale, zero and ±25 guides.
- Specify flat-momentum neutrality, warm-up and invalid-close recovery.
- Integrate with picker, layouts/templates, README and Playground.
- Package: `@shiye515/trading-chart`; no public props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add TSI calculation and pane behavior to built-in indicators.

## Impact

Affects indicator calculation/catalog, bounded pane rendering, root/package tests, README and Playground. No new dependencies.

## Non-Goals

- TSI histogram, alerts or crossover signals.
- Changes to RSI, PPO or other EMA studies.
- User-configurable threshold guides or scale bounds.
