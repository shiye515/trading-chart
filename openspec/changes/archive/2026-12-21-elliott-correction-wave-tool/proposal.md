# Proposal

## Why

The Patterns menu now supports Elliott Impulse Wave but cannot annotate the corrective A–B–C phase that follows it.

## What Changes

- Add a four-anchor Elliott Correction Wave with chronological pivots labeled `0`, `A`, `B` and `C`.
- Add the tool to Patterns and Quick Search; support progressive preview, editing, history and layout persistence.
- Public API: extend `@shiye515/trading-chart`'s exported `DrawingType` with `elliottCorrectionWave`; the published manifest and dependencies do not change. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Elliott Correction Wave drawing behavior.

## Impact

Affects drawing types, multi-anchor handling, renderer, hit testing, layout validation, Patterns menu, Quick Search, README and tests.

## Non-Goals

- Elliott rules validation, automatic wave recognition, forecasts or trading signals.
- Other Elliott wave or triangle-wave tools.
