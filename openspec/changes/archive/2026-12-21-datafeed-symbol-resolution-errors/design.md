# Design

## Context

The Datafeed session's `connect()` resolves readiness and the current symbol before subscribing or requesting history. Its current catch path publishes an empty snapshot with no error field. `historyError` and `historyEmpty` already represent independent history-request outcomes.

## Goals / Non-Goals

**Goals:**

- Expose a connection-setup error distinct from history-page errors.
- Provide a manual action that retries readiness and symbol resolution for the current symbol.
- Keep the chart empty and avoid history/subscription/demo fallback until setup succeeds.

**Non-Goals:**

- Reporting synchronous or asynchronous live-stream failures; subscription exceptions remain non-fatal to history browsing.
- Automatic retries, timeout handling, provider-specific exception messages or comparison-feed errors.

## Decisions

1. **Add `connectionError` to Datafeed snapshots.** Set a stable generic message when `onReady`, `resolveSymbol` or base-interval validation fails. Do not publish raw exception text, which may include transport details. Successful setup clears this field before history loading starts.

2. **Retry by rerunning the existing connection sequence.** Expose a hook-level `retryConnection` action that is available only after setup failure. It clears the error, sets loading and reruns readiness/resolution for the current symbol. The initial failure happens before subscription, so retry cannot duplicate a successful subscription. Reusing `retryHistory` was rejected because no resolved `SymbolInfo` exists yet.

3. **Keep connection and history UI distinct.** Show a non-modal alert with `Retry datafeed connection` for connection setup failures. Keep the existing `Retry history load` control for `getBars` failures. Successful connection clears only the connection error and proceeds through normal history/error handling.

4. **Preserve no-fallback behavior.** Failed setup leaves the primary series empty and does not call `getBars` or `subscribeBars`. The chart never switches to synthetic data for a failed Datafeed.

## Risks / Trade-offs

- [Risk] A provider error may be permanent, such as unsupported `baseInterval`. → Keep retry manual and allow the same generic error to return after a failed retry.
- [Risk] A retry may race with symbol/feed replacement. → Reuse the active-session guard; disposed sessions ignore late resolution results.
- [Trade-off] Provider-specific details are not shown. → Use a stable generic message and keep diagnostics to the Datafeed host.

## Migration Plan

Add `connectionError` and `retryConnection` to internal snapshots/session controls, render an accessible connection alert, test readiness/resolution/config failures and successful/repeated retries, update README, then run `pnpm check` and strict OpenSpec validation. No scratch consumer project has been run.
