# Proposal

## Why

The chart can show loaded history when a live subscription throws, but it silently stops receiving updates. The Datafeed API has no way to report a later disconnect, so users cannot tell that the chart has gone stale or retry the stream.

## What Changes

- Add an optional stream-status callback to `subscribeBars`, reporting `connected` or `disconnected`; existing three-argument implementations remain compatible and are considered connected when subscription returns.
- Show a non-modal live-update warning and a manual Retry live updates action when the primary stream disconnects or subscription throws.
- Retry the current symbol's stream without clearing loaded history or re-requesting bars.
- Package `@shiye515/trading-chart`: this is an additive public API change; add a minor changeset and ESM/CommonJS type coverage.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: expose and recover live Datafeed stream status while retaining loaded history.
- `packaging/npm-package`: export `DatafeedStreamStatus` and the optional `subscribeBars` status callback signature.

## Impact

Affects Datafeed type declarations, stream subscription lifecycle, chart feedback/UI, tests, README and a changeset. History errors and connection setup errors remain distinct.

## Non-Goals

- Automatic reconnect/backoff, provider-specific messages, comparison-stream UI or history reload on retry.
- Detecting asynchronous disconnects for existing Datafeeds that do not invoke the optional status callback.
