# Design

## Context

`useDatafeed` exposes only bars/loading/info. In `readPage`, rejected requests and invalid pages set `stopped=true`, discard the cause and emit no error. The chart can render partial bars but has no visible indication that older history failed.

## Goals / Non-Goals

**Goals:**

- Expose retryable history-page failure state from the Datafeed hook.
- Show a non-modal, accessible message and a manual Retry control in the chart.
- Preserve valid loaded bars and clear the error after a successful retry.

**Non-Goals:**

- Automatic retries, timers or changes to stream-subscription handling.
- Symbol `onReady`/`resolveSymbol` failures, comparison-feed errors or synthetic fallback.

## Decisions

1. **Add `historyError` to Datafeed snapshots.** Store a stable user-facing message for a rejected `getBars` call or an invalid history page. A valid page clears the error. Do not expose raw provider exception text by default; it may contain transport details.

2. **Add a hook-level manual retry action.** The retry action clears the stopped/error state and repeats the current history window. A new session or symbol change already resets the snapshot. Reusing `loadMore` was rejected because it represents panning to older data and could be triggered repeatedly at the history boundary.

3. **Keep feedback non-modal and non-destructive.** Show a compact `role="alert"` message with `Retry history load` in the chart plot surface. Keep previously loaded bars and all chart interactions available. When no bars loaded, show only the error state; never fall back to demo/synthetic bars.

4. **Keep retry manual.** Do not automatically loop after failure. A failed retry restores the same error message and leaves Retry available; a successful page merges through existing deduplication and can continue paging normally.

## Risks / Trade-offs

- [Risk] A malformed page may indicate a provider bug rather than a transient network issue. → Show the same safe retryable error, and validate the result again before merging.
- [Risk] An error overlay could obscure chart interaction. → Keep it compact and positioned in a reserved top-of-plot area; do not block the rest of the canvas.
- [Trade-off] The user sees a generic message rather than provider exception details. → Avoid leaking URLs/internal error strings in chart UI and keep the UI stable across adapters.

## Migration Plan

Extend the hook snapshot and retry method, guard invalid-page and rejection paths, add the chart alert/retry control and styles, test initial/partial failure plus successful and failed retries, update README, and run `pnpm check` and strict OpenSpec validation. No scratch project has been run.
