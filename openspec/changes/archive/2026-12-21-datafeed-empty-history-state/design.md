# Design

## Context

`validPage` currently requires a non-empty `bars` array, so `{ bars: [], noData: true }` reaches the same error path as malformed data. The Datafeed contract already defines `noData` as the end of available history.

## Goals / Non-Goals

**Goals:**

- Accept an empty page only when `noData` is true.
- Distinguish valid empty history from retryable fetch/protocol errors.
- Preserve existing bars on later empty terminal pages and clear the empty status when live data arrives.

**Non-Goals:**

- Changing symbol resolution, subscription error or static `data` behavior.
- Adding automatic retries or changing public `HistoryResult` types.

## Decisions

1. **Use `noData` to classify empty pages.** An empty `bars` array with `noData=true` is a valid terminal result. An empty array with `noData=false` remains invalid because it provides no bars while promising more history; retain the existing error/retry path. Non-empty pages continue through existing validation and deduplication.

2. **Add `historyEmpty` to the hook snapshot.** Set it only when an empty terminal page leaves the merged primary data empty. If a later page is empty after valid bars, stop paging without changing the visible data or setting the empty flag. Clear the flag when a valid history bar or live bar is accepted. A final pending live push takes precedence over empty history.

3. **Use a non-retryable status message.** When `historyEmpty` is true, show `No chart history is available.` as `role="status"` without a Retry button. Keep it separate from `role="alert"` and the existing retryable history error. Do not display it for initial request errors or resolution failures.

4. **Keep the public feed contract unchanged.** The existing `HistoryResult` shape is sufficient; the new distinction is internal to hook state and UI. Adding a separate Datafeed status field was rejected as unnecessary.

## Risks / Trade-offs

- [Risk] A provider could incorrectly mark a temporary gap as terminal. → Trust `noData=true`, stop paging and keep the UI status non-error; a future live push can clear it.
- [Risk] Pending live data may race with an empty response. → Decide empty state only after the initial merge/pending push processing.
- [Trade-off] The user sees a generic no-history message rather than a provider-specific explanation. → Keep messages stable across adapters and avoid exposing transport details.

## Migration Plan

Update `validPage` and snapshot state, render the empty status, test initial empty terminal/invalid empty/paged empty/live push paths, update README and main specs, then run `pnpm check` and strict OpenSpec validation. No scratch consumer project has been run.
