# Proposal

## Why

Patterns currently covers Triangle and Head and Shoulders, but omits the common Double Top/Bottom reversal sketch used to mark two extrema and their intervening neckline.

## What Changes

- Add a three-anchor Double Top/Bottom tool that infers top or bottom from the anchor prices.
- Draw the two-leg outline and a dashed neckline ray with a pattern label.
- Add the tool to Patterns and Quick Search; support preview, edit, history and layout persistence.
- Package `@shiye515/trading-chart`: extend exported `DrawingType` with `doubleTopBottomPattern`; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add manual Double Top/Bottom pattern drawing behavior.

## Impact

Affects drawing type, multi-anchor handling, pattern renderer/hit testing, layout validation, Patterns menu, Quick Search, README and tests. No new dependencies.

## Non-Goals

- Automatic market-pattern scanning or alerts.
- Calculating breakout targets or requiring equal-height extrema.
- Changing Triangle or Head and Shoulders behavior.
