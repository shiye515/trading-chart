# Proposal

## Why

When a Datafeed history page rejects or returns an invalid result, `useDatafeed` currently stops paging and drops the error. Users can be left with an empty or partial chart without knowing why data stopped or how to retry.

## What Changes

- Surface a non-modal, accessible error state when a history page fails or returns invalid data.
- Preserve already loaded bars and keep the chart interactive; never substitute synthetic/demo data for a failed feed.
- Provide a Retry action that requests the failed history again and clears the error after a successful response.
- Package `@shiye515/trading-chart`: no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: report and retry Datafeed history-page failures while preserving valid loaded chart data.

## Impact

Affects `useDatafeed` snapshot/error state, the chart's accessible in-plot status/retry control, tests and README. No package API or changeset change is required.

## Non-Goals

- Retry policy, timers or automatic network retries.
- Changing symbol-resolution errors, subscription failures or comparison-series errors in this change.
