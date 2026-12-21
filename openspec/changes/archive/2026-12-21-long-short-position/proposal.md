# Proposal

## Why

Price range now visualizes past movement, but users still lack a persistent way to compare a planned trade's entry, stop and profit target against chart prices. Long/Short Position tools extend the existing drawing workflow with a directional risk/reward view.

## What Changes

- Enable Long position and Short position entries in Prediction and measurement tools.
- A drag sets the entry point and stop price across a time span; the target is derived at a fixed 2:1 reward-to-risk ratio. The drawing shows separate risk/reward zones and percentage/risk-reward labels.
- Position drawings participate in existing selection, movement, locking, hiding, deletion, Undo/Redo, layout save/load and symbol/data-source cleanup.
- No public API, manifest or dependency changes; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: enable Long/Short Position drawings and define their anchored risk/reward behavior and lifecycle.

## Impact

Affects the Prediction and measurement menu, drawing types, position calculations, Canvas rendering, hit testing, layout validation, tests, README and Playground.

## Non-Goals

- Account balance, leverage, quantity sizing, commissions or currency-denominated P&L.
- Custom risk/reward ratio, settings dialog or independent target handle.
- Changing temporary Measure or Price range behavior.
