# Proposal

## Why

Simple moving averages treat every close equally, even when trading activity varies greatly. Volume Weighted Moving Average (VWMA) weights each close by its volume, providing a price overlay that responds more strongly to high-volume bars.

## What Changes

- Add built-in VWMA with a 20-bar default period.
- Calculate rolling sum(close × volume) divided by rolling volume; gaps appear for invalid data or zero-volume windows.
- Render as a price overlay and integrate with picker, layouts/templates, README and Playground.
- No public API or manifest changes; add a minor changeset for `@shiye515/trading-chart`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register VWMA calculation and price-overlay behavior.

## Impact

Affects built-in indicator calculations/catalog, root and package tests, README and Playground. No new dependencies.

## Non-Goals

- VWAP or session-based cumulative calculations.
- Alternative price sources or signal generation.
- Changes to SMA or existing overlay indicators.
