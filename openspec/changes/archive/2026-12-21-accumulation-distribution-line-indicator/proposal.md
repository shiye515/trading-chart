# Proposal

## Why

OBV assigns all volume to a bar based only on close direction. Accumulation/Distribution adds a volume-weighted measure of where the close sits inside each bar's range, providing a distinct view of buying and selling pressure.

## What Changes

- Add a no-input Accumulation/Distribution Line (A/D) built-in using money-flow multiplier × volume and a running total.
- Show it in a separate pane with a zero baseline; preserve cumulative state through invalid bars.
- Integrate with picker, legend, layouts/templates, README and Playground.
- No public API or published manifest changes; add a minor changeset for `@shiye515/trading-chart`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register and calculate the Accumulation/Distribution Line and define its separate pane behavior.

## Impact

Affects built-in calculation/catalog, indicator pane scaling, root/package tests, README and Playground. No dependencies or public API props change.

## Non-Goals

- Chaikin Money Flow or oscillator variants.
- Trading signals, alerts or execution.
- Modifications to OBV or MFI behavior.
