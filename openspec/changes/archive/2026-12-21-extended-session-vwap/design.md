# Design

## Context

See the proposal and VWAP delta. `SymbolInfo.session` defines regular hours. The indicator context already receives the active session description, mode, timezone and interval duration; the Playground also has an Exchange session feed.

## Goals / Non-Goals

**Goals:**

- Add optional `extendedSession` to resolved symbol metadata using the existing weekly schedule syntax.
- In Extended mode, pass `extendedSession` as the active VWAP schedule; Regular mode continues to pass `session`.
- Keep VWAP's local-date fallback when the active mode has no valid segmented schedule.

**Non-Goals:**

- Filter extended bars by `extendedSession`; Extended mode continues to use all feed minutes.
- Infer extended hours for feeds that omit the field.
- Add separate pre-market and post-market VWAP lines.

## Decisions

1. **Make `extendedSession` optional.** Existing datafeeds keep their behavior and remain source-compatible. Consumers that provide the field get session-open reset in Extended mode.

2. **Select one active schedule before calculation.** `TradingChart` chooses `info.session` or `info.extendedSession` based on the current Session mode and forwards it through the existing calculation context. The VWAP algorithm remains unaware of symbol metadata field names.

3. **Fallback by mode.** If no valid extended schedule exists, Extended mode uses exchange-local date reset; Regular mode continues using the regular session schedule. An invalid field never prevents symbol resolution.

4. **Keep session filtering unchanged.** The datafeed already filters minute data in Regular mode and preserves all source minutes in Extended mode. The new metadata only determines VWAP's cumulative anchor.

## Risks / Trade-offs

- [Risk] `extendedSession` schedules can be incorrect or stale. → Validate using the existing session parser and fall back to local date without rejecting the symbol.
- [Risk] Extended schedules may differ among exchanges. → Leave the field feed-supplied and optional; do not invent a default.
- [Trade-off] VWAP combines all extended bars into one cumulative line. → Defer separate pre/post-market lines.

## Migration Plan

Add the optional SymbolInfo field, pass the active schedule, update the Exchange session Playground feed and tests, add a minor changeset, then run Playground and `pnpm check`. Existing feeds and layouts require no migration.
