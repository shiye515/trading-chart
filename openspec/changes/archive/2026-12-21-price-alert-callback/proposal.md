# Proposal

## Why

Local price alerts currently trigger only an in-chart live status, so a React host cannot forward a crossing to its own notification system or business workflow. Expose the already-detected trigger as an optional typed callback.

## What Changes

- Add optional `onPriceAlert` to `TradingChartProps` and export `PriceAlertEvent` from the package root.
- Report each one-shot alert trigger with alert id, symbol, threshold, crossing direction and the raw primary bar that triggered it.
- Keep local status/line behavior unchanged; do not emit for historical bars or Bar Replay.
- `@shiye515/trading-chart`: public API addition with a minor changeset; no manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: report local price-alert trigger events to the chart host.
- `packaging/npm-package`: expose `PriceAlertEvent` and `TradingChartProps.onPriceAlert` in ESM/CommonJS declarations.

## Impact

Affects `TradingChartProps`, the alert crossing lifecycle, package type barrels, ESM/CommonJS fixtures, tests, README and a changeset.

## Non-Goals

- Sending messages through any external service or browser notification API.
- Changing alert creation, crossing rules, persistence or Bar Replay behavior.
