# Proposal

## Why

Price labels are currently formatted from the visible tick step, so applications cannot enforce a consistent decimal precision for a market or presentation. Add a small override while preserving the existing automatic behavior when it is not supplied.

## What Changes

- Add optional `pricePrecision` (integer 0–10) to `TradingChartProps`.
- Apply the override consistently to price-axis ticks, latest-price tags, legend OHLC/change values and crosshair price labels; omit it to retain the current step-derived precision.
- Export the prop through ESM and CommonJS declarations, document it and test representative precisions.
- `@shiye515/trading-chart`: public API addition with a minor changeset; no manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: support a user-selected decimal precision for displayed prices.
- `packaging/npm-package`: expose the optional `pricePrecision` prop in package declarations.

## Impact

Affects the `TradingChartProps` API, price formatting and all consumers of formatted price labels, package type fixtures, tests, README and a changeset.

## Non-Goals

- Locale/grouping separators, currency symbols, significant-digit modes or custom formatting callbacks.
- Changing raw prices, price-scale calculations, datafeed metadata or saved layouts.
