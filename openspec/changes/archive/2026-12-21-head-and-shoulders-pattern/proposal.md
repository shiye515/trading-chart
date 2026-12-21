# Proposal

## Why

The Patterns menu currently offers only Triangle pattern. A manually constructed Head and Shoulders drawing adds another common technical-analysis annotation and exercises multi-anchor editing and persistence.

## What Changes

- Add a five-anchor Head and Shoulders drawing in the Patterns menu.
- Connect left shoulder, left neckline, head, right neckline and right shoulder; draw a dashed neckline between the two neckline pivots.
- Persist, edit, lock, hide, delete and undo/redo it through the existing drawing lifecycle.
- Package `@shiye515/trading-chart`: add the drawing feature; no new props, manifest fields or dependencies; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: extend the Patterns drawing requirement with Head and Shoulders.

## Impact

Affects drawing types, pointer placement, renderer/hit testing, object tree, layout validation, README and tests. The existing Triangle tool remains unchanged.

## Non-Goals

- Automatic chart pattern detection or trading signals.
- Bullish/bearish neckline breakout calculations.
- Configurable labels, colors or additional pattern variants.
