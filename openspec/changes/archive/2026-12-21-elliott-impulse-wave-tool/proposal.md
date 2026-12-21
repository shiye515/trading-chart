# Proposal

## Why

The Patterns menu includes Triangle and reversal sketches but lacks the six-pivot Elliott Impulse Wave drawing used to annotate a five-wave move.

## What Changes

- Add a six-anchor Elliott Impulse Wave drawing that connects pivots 0–5 and labels each anchor.
- Add the tool to Patterns and Quick Search; support progressive preview, editing, history and layout persistence.
- Public API: extend `@shiye515/trading-chart`'s exported `DrawingType` with `elliottImpulseWave`; the published manifest and dependencies do not change. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Elliott Impulse Wave drawing behavior.

## Impact

Affects drawing types, multi-anchor handling, renderer, hit testing, layout validation, Patterns menu, Quick Search, README and tests.

## Non-Goals

- Elliott Correction Wave or other Elliott tools.
- Automatic wave recognition, rule validation, target forecasts or signals.
