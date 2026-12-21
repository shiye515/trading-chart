# Design

## Context

See proposal and Pivot Points Standard delta. Indicator definitions receive source bars plus optional calculation context, including exchange timezone; overlay plots already share the main price scale.

## Goals / Non-Goals

**Goals:**

- Calculate seven daily Pivot Points Standard levels from the previous nonempty exchange-local date.
- Repeat the same levels for every bar of the current date, aligned one-to-one with source timestamps.
- Render all seven levels in the price pane without creating a separate pane.
- Handle the first loaded date, invalid bars, missing days and non-finite formulas safely.

**Non-Goals:**

- Weekly/monthly periods, session-defined dates, or alternative pivot formulas.
- Custom colors, inputs, labels or alerts.
- Inferring missing OHLC bars or values.

## Decisions

1. **Use an exchange-local date key.** Reuse the cached calendar-date formatter already used by VWAP, with UTC fallback when the timezone is absent or invalid. Group source bars by date key, not display timezone.

2. **Use the last valid HLC in each date.** Aggregate high=max(high), low=min(low), close=last valid close. Invalid HLC bars do not affect the summary; a date with no valid HLC cannot seed the next date's pivots. Empty calendar days are naturally skipped because no source bars create a group.

3. **Activate pivots at the next data date.** On the first bar whose date key changes, compute P/R/S from the completed prior nonempty date and emit those constant values for this and later bars of the new date. The first loaded date stays null.

4. **Keep the calculation input-free.** Use the standard seven-level formulas and plot each level as a line overlay; avoiding inputs keeps the study easy to add and preserves built-in config stability.

## Risks / Trade-offs

- [Risk] A partial initial history window may start mid-day. → Do not produce levels until a later date boundary completes the first available day.
- [Risk] Extreme HLC can overflow a pivot formula. → Validate all seven outputs together and return nulls for that date.
- [Trade-off] Calendar-day periods differ from exchanges with custom overnight sessions. → Document and test the exchange-local calendar-day grouping explicitly.

## Migration Plan

Register Pivot Points Standard, add calculation/overlay tests and documentation, add a minor changeset, verify package output and run Playground plus `pnpm check`. Existing saved layouts remain unchanged.
