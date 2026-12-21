# Proposal

## Why

The drawing toolbar has Fibonacci retracement and Trend-Based Extension, but no Fibonacci Fan. Adding the standard two-anchor fan closes a common gap in technical-analysis drawing tools.

## What Changes

- Add a two-anchor Fibonacci Fan with 38.2%, 50% and 61.8% rays extending from the first anchor through projected prices at the second anchor time.
- Label each ray with its ratio and target price; support active price-scale interpolation, selection/editing, history and layouts.
- Add a direct toolbar entry and Quick Search command; add geometry, renderer and hit-test coverage.
- Package `@shiye515/trading-chart`: extend exported `DrawingType` with `fibonacciFan`; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add the Fibonacci Fan drawing tool.

## Impact

Affects drawing type, geometry, renderer, hit testing, layout validation, toolbar, Quick Search, README and tests. No new dependencies.

## Non-Goals

- Automatic trend detection.
- Editing per-ray ratios or colors.
- Fib arcs, time zones or retracement changes.
