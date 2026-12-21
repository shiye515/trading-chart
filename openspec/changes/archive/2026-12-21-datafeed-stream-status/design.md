# Design

## Context

`Datafeed.subscribeBars` currently accepts only the symbol, bar callback and subscriber id. `start()` treats a normal return as success and catches synchronous throws so history can still load. There is no status channel for later stream disconnects. The primary `useDatafeed` snapshot and chart already have separate history/connection error states.

## Goals / Non-Goals

**Goals:**

- Add an optional public status callback without breaking existing three-argument providers.
- Track live status in the Datafeed snapshot and show a retryable primary-stream warning.
- Resubscribe the current symbol without clearing loaded history or issuing another `getBars` request.

**Non-Goals:**

- Automatic reconnect/backoff, status details or comparison-stream UI.
- Reporting asynchronous failures for providers that do not call the optional status callback.

## Decisions

1. **Add `DatafeedStreamStatus = 'connected' | 'disconnected'`.** Extend `subscribeBars` with an optional fourth `onStatus` callback. Existing providers may keep their current three-argument implementation. A call that returns normally without a status callback is treated as connected; a synchronous throw is disconnected. If the provider calls `onStatus` synchronously, its latest report takes precedence over optimistic success.

2. **Guard status and bar callbacks by subscription generation.** Each subscription attempt captures its generation and subscriber id. After retry replaces the subscription, callbacks from older generations are ignored so stale events cannot change status or bars.

3. **Retry by replacing only the stream.** On primary-stream disconnect, the UI offers manual retry. If an existing subscription was registered, unsubscribe its current id once; then use a fresh unique id and subscribe for the same resolved symbol. Do not call `getBars` or clear existing bars. A failed resubscribe leaves the stream disconnected and Retry available. If unsubscribe throws, keep the disconnected state and do not create a duplicate subscription.

4. **Keep stream and history feedback independent.** Add `streamStatus` to snapshots, with `null` while no status is available/connecting. Show the live-update warning only for `disconnected`; hide it after `connected`. Leave history error and empty-history messages unchanged.

5. **Expose the additive API through existing package exports.** Export `DatafeedStreamStatus`, update ESM/CommonJS declaration tests and add a minor changeset. No new component prop is needed.

## Risks / Trade-offs

- [Risk] Existing providers cannot report later asynchronous disconnection. → Keep the callback optional and state this limitation in the README; normal-return providers remain compatible.
- [Risk] A provider may send late status/bar callbacks after retry. → Ignore callbacks whose generation is no longer current.
- [Trade-off] Status reports are generic. → Avoid provider-specific text and keep diagnostics in the feed implementation.

## Migration Plan

Extend Datafeed typing and package exports, track status and generation in the session, add primary chart warning/Retry, test callback status, sync/async disconnection, resubscription and stale events, update README and a minor changeset, then run `pnpm check` and strict OpenSpec validation. No scratch consumer project has been run.
