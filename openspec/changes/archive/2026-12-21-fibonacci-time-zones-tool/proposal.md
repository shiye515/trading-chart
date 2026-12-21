# Proposal

## Why

Technical-analysis drawing tools include Fibonacci Time Zones, which project vertical guides from an anchor interval to show time multiples. The chart currently has no time-projection drawing.

## What Changes

- Add a two-anchor Fibonacci Time Zones drawing using bar-index distance, with zones at 0, 1, 2, 3, 5, 8, 13, 21, 34, 55 and 89 intervals.
- Draw labeled vertical guides through the price plot, including forward projections into the right-side blank area.
- Add direct toolbar and Quick Search entry points plus edit, hit-test and layout support.
- Package `@shiye515/trading-chart`: extend the exported `DrawingType` with `fibonacciTimeZones`; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Fibonacci Time Zones drawing behavior.

## Impact

Affects drawing type, time-index conversion, rendering, hit testing, toolbar, Quick Search, layout validation, README and tests. No new dependencies.

## Non-Goals

- Price projections or forecasting.
- Calendar-day or exchange-session intervals; zones use source-bar slots.
- Configurable Fibonacci sequence or labels.
