# Proposal

## Why

The Datafeed contract uses `noData` to report that no earlier history exists, but the hook currently rejects every empty page. A valid `{ bars: [], noData: true }` response is therefore shown as a load error with Retry, even when the symbol simply has no history.

## What Changes

- Treat an empty terminal page (`bars: []`, `noData: true`) as valid no-history, distinct from a rejected request or invalid empty page.
- Show an accessible non-retryable empty-history status only when no bars are available; preserve partial history when an older empty terminal page arrives.
- Clear the empty state when a valid live bar arrives.
- Package `@shiye515/trading-chart`: no public API, manifest or dependency change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: accept valid empty terminal Datafeed history and expose an accessible empty-history state distinct from request errors.

## Impact

Affects Datafeed page validation/snapshot state, the chart's empty-history message, tests and README. Retryable error handling for rejected/invalid pages remains unchanged.

## Non-Goals

- Changing symbol resolution, subscription failure, comparison-feed or static empty-data behavior.
- Adding automatic retry or changing the `HistoryResult` shape.
