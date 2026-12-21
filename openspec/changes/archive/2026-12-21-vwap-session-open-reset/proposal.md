# Proposal

## Why

VWAP currently resets at exchange-local midnight, so it includes pre-market and resets after the regular open on the wrong bar. On aggregated intervals, the chart bucket that contains the opening minute can start before that minute; VWAP should start there.

## What Changes

- Extend `IndicatorCalculationContext` with optional session metadata, session mode and display interval duration.
- For regular-mode segmented sessions, reset VWAP in the first display bar whose interval bucket contains the scheduled open. Retain exchange-local date reset for `24x7`, extended mode, missing or invalid schedules.
- Package `@shiye515/trading-chart`: additive optional public context fields; no manifest changes; add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: define session-open VWAP reset and calculation context metadata.

## Impact

Affects indicator context, built-in VWAP calculation, chart context forwarding, tests and README. No dependencies.

## Non-Goals

- Exchange holiday calendars or early-close schedules.
- Separate extended-hours VWAP anchors.
- Custom reset policies, VWAP bands or anchor tools.
