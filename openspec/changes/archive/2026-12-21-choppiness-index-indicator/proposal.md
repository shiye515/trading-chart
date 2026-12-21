# Proposal

## Why

The chart has several momentum and trend-strength oscillators but lacks a measure of whether price action is directional or range-bound. Choppiness Index compares accumulated true range with the full high-low span over a window to show market choppiness.

## What Changes

- Add built-in Choppiness Index (CHOP), default length 14.
- Calculate `100 × log10(sum(TR) / (highest high - lowest low)) / log10(length)` on complete OHLC windows.
- Render one line in a fixed 0–100 pane with 38.2 and 61.8 guides.
- Leave the output blank for zero range or invalid OHLC windows; recover after a complete valid window.
- Update picker/catalog, layout behavior, README, Playground and tests.
- Package `@shiye515/trading-chart`: public package API adds one built-in study; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add CHOP calculation and pane behavior.

## Impact

Affects built-in calculation, bounded-pane renderer, source/package catalogs, root tests, README and Playground. No new dependencies.

## Non-Goals

- Add trend signals, alerts or crossing strategies.
- Change ATR, true-range handling in existing indicators or other oscillators.
- Make the 38.2/61.8 guides configurable.
