# Proposal

## Why

The chart has anchored VWAP as a drawing but lacks the standard session VWAP indicator. It also does not expose exchange timezone to indicator calculations, so a VWAP cannot reset on the symbol's local trading date.

## What Changes

- Add a VWAP overlay using cumulative volume-weighted typical price `(high + low + close) / 3`, resetting at exchange-local date boundaries.
- Add an optional calculation context with exchange timezone, preserving compatibility with existing indicator definitions.
- Add VWAP to the built-in catalog and picker; document its default behavior and add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: expose calculation timezone and define session VWAP behavior.

## Impact

Affects indicator types/calculation, TradingChart context passing, built-ins/catalog/tests, README and package API. No dependencies or manifest changes.

## Non-Goals

- VWAP bands, standard deviation envelopes or custom sources.
- Custom anchor times or non-daily reset modes.
- Changing Anchored VWAP drawing behavior.
