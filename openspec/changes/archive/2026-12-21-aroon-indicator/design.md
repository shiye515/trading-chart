# Design

## Context

See `proposal.md` and the Aroon delta. Existing bounded oscillators render fixed 0–100 axes; rolling indicators preserve input alignment and produce nulls until a complete valid window is available.

## Goals / Non-Goals

**Goals:**

- Add Aroon Up/Down with a 25-period default.
- Use a window of the current bar plus `period` prior bars.
- Use the most recent index when the rolling high or low is tied.
- Show two lines in a separate fixed-scale pane with 30/70 guides.

**Non-Goals:**

- Aroon oscillator (Up minus Down).
- Smoothing, alerts or trade signals.
- Changes to existing bounded oscillator behavior.

## Decisions

1. **Use `period + 1` bars.** For period 25, inspect 26 bars including current. Bars since extreme ranges from 0 (current bar) to 25 (oldest bar), producing 100 at a current extreme and 0 when the extreme is exactly 25 bars old. A 25-bar inclusive window was rejected because it only represents 0–24 elapsed bars.

2. **Prefer the newest tie.** Scan each window from newest to oldest and choose the first equal extreme. This means a repeated high/low resets bars-since-extreme to zero at the latest matching bar, matching the indicator's recency interpretation.

3. **Require valid high/low ranges.** Each bar must have finite high/low and high ≥ low. Close/open are unnecessary for this formula. Any invalid bar nulls both outputs for each window that includes it; windows resume as soon as the invalid bar expires.

4. **Use a fixed bounded oscillator scale.** Aroon Up/Down are constrained to 0–100 and use 30/70 reference guides in a dedicated pane. A data-dependent scale was rejected because the threshold values should retain a consistent screen position.

No scratch consumer project was run. Formula, tie, warm-up, invalid recovery, renderer, root/layout, Playground and package tests provide verification.

## Risks / Trade-offs

- [Risk] Different definitions of period/window size shift values by one bar. → Specify `period + 1` and test both endpoints.
- [Risk] Tied extrema may select different bar indices. → Specify the most recent matching extreme and cover repeated highs/lows.
- [Trade-off] Fixed scale can leave unused pane area. → Preserve stable 0–100 interpretation and threshold guides.

## Migration Plan

Register Aroon, add calculation/renderer/root tests, update README and minor changeset, then validate Playground and package. Existing saved layouts need no migration.
