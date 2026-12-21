# Proposal

## Why

The Accumulation/Distribution Line reveals cumulative money flow, but its trend can be hard to compare across time. The Chaikin Oscillator measures the momentum of that flow by comparing fast and slow EMAs of ADL.

## What Changes

- Add a built-in Chaikin Oscillator with fast/slow lengths 3/10 by default.
- Show the EMA difference in a separate pane with a zero baseline; define warm-up and invalid-data recovery.
- Integrate with picker, settings, legend, layouts/templates, README and Playground.
- No public API or manifest change; add a minor changeset for `@shiye515/trading-chart`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register Chaikin Oscillator calculation and zero-baseline pane.

## Impact

Affects built-in calculations/catalog, pane scaling, root/package tests, README and Playground. No new dependencies or public props.

## Non-Goals

- Signal line or histogram variants.
- Chaikin Money Flow calculation.
- Modifications to ADL or other oscillator formulas.
