# Proposal

## Why

Price range reports signed movement, but it does not show the absolute start/end dates and price bounds of a selected rectangle. A Date and Price Range drawing gives users a persistent interval measurement with explicit boundaries.

## What Changes

- Add **Date and Price Range** to Prediction and measurement tools.
- Drag opposite corners to create a persistent interval box labeled with UTC date bounds, minimum/maximum prices, bars crossed and absolute price span.
- Preserve two time/raw-price anchors and reuse drawing selection, editing, history, layout and symbol/data-source lifecycle.
- Keep Price range signed and Measure transient. No public API/manifest/dependency change; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: provide Date and Price Range and distinguish its absolute bounds from the existing Price range and temporary Measure.

## Impact

Affects drawing type, metrics/labels, renderer, hit testing, layout validation, prediction menu, chart tests, README and Playground. No public API change.

## Non-Goals

- Account P&L, signed move/return labels or position sizing.
- Replacing or changing Price range and Measure behavior.
