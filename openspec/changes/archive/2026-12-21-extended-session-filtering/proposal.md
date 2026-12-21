# Proposal

## Why

Extended mode currently shows every minute returned by a feed, even when the symbol provides an `extendedSession` schedule. This can expose overnight bars outside the symbol's defined extended trading window.

## What Changes

- Filter Extended source minutes to a valid, non-24x7 `SymbolInfo.extendedSession` schedule.
- Preserve all-feed behavior when the optional schedule is missing, invalid or `24x7`; keep filtering local when the mode changes.
- Update tests, Playground acceptance and session documentation.
- Package `@shiye515/trading-chart`: no manifest or type change; add a patch changeset for the corrected Extended-mode behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: specify Regular and Extended schedule filtering and fallback.

## Impact

Affects `useDatafeed`, session tests, chart session UI tests, README and a patch changeset. No dependencies or public fields are added.

## Non-Goals

- Synthesize bars where the feed has no data.
- Change Regular filtering, time-zone display, or VWAP reset behavior.
- Infer an extended schedule from the regular `session` value.
