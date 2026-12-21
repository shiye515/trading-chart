# Proposal

## Why

The chart hard-codes 650 bars for its initial/default view and the primary Datafeed history target. Hosts cannot request a wider or narrower startup window, and changing only the viewport would leave Datafeed charts without enough loaded bars.

## What Changes

- Add optional `TradingChartProps.defaultVisibleBars`, an integer from 1 through 6,000, defaulting to 650.
- Use the same effective count for static/feed default-fit views, default resets and the primary Datafeed history target.
- Let an explicit `visibleTimeRange` continue to control the viewport. Invalid/non-integer values fall back to 650; fewer available bars show all available data.
- Publish the prop with a minor changeset; no dependency or manifest change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: configure the default visible bar count and matching primary history buffer.
- `packaging/npm-package`: expose `TradingChartProps.defaultVisibleBars` in ESM/CommonJS declarations.

## Impact

Affects TradingChart defaults/resets, primary Datafeed history loading, public type fixtures, tests, README and a changeset. Existing range tabs and Go to latest behavior remain unchanged.

## Non-Goals

- Capping supplied arrays or changing the series generation maximum.
- Changing explicit visible-range behavior or individual range-tab durations.
