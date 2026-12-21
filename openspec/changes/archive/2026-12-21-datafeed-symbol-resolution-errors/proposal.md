# Proposal

## Why

When `onReady`, `resolveSymbol` or the base-interval check fails, the Datafeed hook currently publishes an empty snapshot and discards the failure. The chart stays blank without a message or a way to retry the current symbol connection.

## What Changes

- Surface a non-modal accessible connection error for readiness, symbol-resolution and unsupported base-interval failures.
- Add a manual retry action that repeats readiness and resolution for the current symbol, then starts history loading and subscription when successful.
- Preserve the no-synthetic-fallback behavior and keep history-page retry errors separate.
- Package `@shiye515/trading-chart`: no public API, manifest or dependency change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: report and retry Datafeed connection/readiness/symbol-resolution failures.

## Impact

Affects Datafeed snapshots and connection lifecycle, accessible chart feedback, tests and README. Synchronous live-subscription failure remains non-fatal to history browsing.

## Non-Goals

- Changing history-page retry behavior, comparison-feed errors or asynchronous subscription status.
- Adding automatic retries, timeouts or provider-specific error text.
