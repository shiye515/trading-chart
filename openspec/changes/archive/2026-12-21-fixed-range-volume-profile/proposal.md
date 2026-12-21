# Proposal

## Why

Visible Range Volume Profile summarizes the current viewport, but users cannot preserve an analysis window or compare a stable, user-selected period while they pan. A fixed-range drawing gives users a persistent volume-at-price profile for the bars between two chosen times.

## What Changes

- Add `Fixed Range Volume Profile` to Prediction and measurement tools and Quick Search.
- Let users select two distinct bar times; compute raw OHLCV volume bins, up/down portions, POC and the 70% value area from the bars in that inclusive interval.
- Render the profile at the later time boundary using the existing price scale and OHLCV estimate. Support editing, selection, lock/hide, delete, Undo/Redo and layout save/load.
- Package `@shiye515/trading-chart`: no manifest or public type changes; add a minor changeset for the new drawing tool.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add a persistent fixed-time-range volume-profile drawing.

## Impact

Affects drawing tool registration/anchors, raw-bar profile calculation and rendering, object layout validation, toolbar/Quick Search, tests, README and a changeset.

## Non-Goals

- Tick/trade-level reconstruction, lower-timeframe fetching, editable profile bin settings or a separate pane.
- Changing the viewport, price scale or underlying chart data.
