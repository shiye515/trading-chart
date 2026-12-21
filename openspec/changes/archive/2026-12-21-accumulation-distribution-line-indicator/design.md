# Design

## Context

See `proposal.md` and the ADL delta. Built-ins already support cumulative separate-pane lines; the renderer has a zero-baseline path for signed cumulative studies.

## Goals / Non-Goals

**Goals:**

- Register no-input `accumulationDistribution` with one `adl` line plot.
- Calculate standard money-flow multiplier × volume and cumulative total.
- Preserve the current total through invalid bars and recover on the next valid bar.
- Keep zero visible in the pane scale and draw its baseline.

**Non-Goals:**

- Smooth the line or calculate Chaikin Money Flow.
- Color bars by direction or add OHLC comparison state.
- Change OBV behavior or public API props.

## Decisions

1. **Use the close-location multiplier.** For non-flat bars, compute `((close-low)-(high-close))/(high-low)`, then multiply by volume and add to the running total. For a flat range, multiplier is zero. This incorporates close location within the bar, unlike OBV's sign-only close comparison.

2. **Treat malformed OHLCV as an output gap.** Require finite OHLCV, nonnegative volume, `high >= low`, and `low <= close <= high`. An invalid bar emits null without changing the accumulator; the next valid bar immediately adds its flow. Requiring a previous close was rejected because ADL does not compare bars.

3. **Start from zero and include the first bar's flow.** The first valid output is that bar's money-flow volume. This makes the line an actual cumulative sum rather than emitting a seed zero that omits the first bar's contribution.

4. **Reset on numeric overflow.** If money-flow volume or the new total is non-finite, emit null and reset accumulation to zero. Keeping an unusable infinite total was rejected because it would poison every later value.

5. **Reuse the existing line pane and zero baseline.** ADL is a separate line pane that includes zero; no dedicated renderer or plot type is required.

No scratch consumer project was run. Formula, invalid/recovery, overflow, pane/root, Playground and package tests provide verification.

## Risks / Trade-offs

- [Risk] Invalid volume can poison a cumulative line. → Reject non-finite or negative volume and preserve the total across the gap.
- [Risk] Flat high-low ranges cause division by zero. → Use zero multiplier for such bars.
- [Trade-off] Overflow resets the cumulative origin. → Prefer finite future values over propagating Infinity.

## Migration Plan

Register ADL and zero-baseline pane semantics, add formula/root/package tests, document the indicator, add a minor changeset, and verify it in Playground. Existing layouts need no migration.
