# Proposal

## Why

VWAP can reset at regular-session open, but feeds have no way to describe a distinct extended-hours schedule. In Extended mode, the indicator therefore falls back to local-date reset even when the source can supply an extended opening time.

## What Changes

- Add optional `SymbolInfo.extendedSession` metadata using the existing session schedule format.
- Use this schedule for VWAP reset in Extended mode; retain regular session behavior in Regular mode and local-date fallback when no valid schedule exists.
- Update the Playground Exchange session feed with an extended schedule and add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: define optional extended-session metadata and VWAP reset selection.

## Impact

Affects the public `SymbolInfo` interface, chart context selection, VWAP tests, Playground feed, README and package tests. No manifest or dependency changes.

## Non-Goals

- Extended-session minute filtering; Extended mode already includes all feed minutes.
- Guessing extended hours when a feed omits metadata.
- Holiday calendars, early closes, or separate pre-market/post-market VWAP lines.
