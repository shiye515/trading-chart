# Proposal

## Why

Price momentum is currently shown through oscillators such as ROC and Chaikin, while volume is studied separately. Elder's Force Index combines price change and trading volume to show the strength of buying or selling pressure.

## What Changes

- Add Elder's Force Index, calculating close-to-close change × volume and smoothing it with EMA length 13.
- Display the signed result in a separate pane with a zero baseline; restart warm-up after invalid input.
- Integrate with picker, settings, layouts/templates, README and Playground.
- No public API or package manifest changes; add a minor changeset for `@shiye515/trading-chart`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register Force Index calculation, configuration and signed pane behavior.

## Impact

Affects built-in calculation/catalog, signed pane scaling, root/package tests, README and Playground. No new dependencies or public props.

## Non-Goals

- A raw unsmoothed plot or multi-length signal-line variant.
- Trading signals, alerts or execution.
- Modifications to ROC, OBV or Chaikin calculations.
