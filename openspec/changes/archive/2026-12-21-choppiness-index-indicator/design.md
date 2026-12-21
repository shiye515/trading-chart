# Design

## Context

See `proposal.md` and the CHOP delta. Built-in indicators return timestamp-aligned points with nulls for incomplete windows; the pane renderer supports bounded oscillators and reference levels.

## Goals / Non-Goals

**Goals:**

- Add `choppinessIndex` with default period 14 and minimum period 2.
- Calculate the logarithmic ratio of rolling true range to the period high-low span.
- Reset the true-range previous-close reference across malformed OHLC.
- Render a fixed 0–100 pane with 38.2/61.8 guides.

**Non-Goals:**

- Additional smoothing or signal output.
- Custom reference levels or strategy signals.
- Changes to other indicators' true-range formulas.

## Decisions

1. **Use one TR sample for each bar in the period.** At a valid run's first bar use `high-low`; later bars use `max(high, previousClose)-min(low, previousClose)`. This matches standard true range while keeping output aligned to the current bar, rather than delaying until a second close exists.

2. **Require period ≥2.** The formula divides by `log10(period)`, which is zero at period 1. Expose a minimum of 2 and clamp invalid configured periods through the existing period normalization.

3. **Use rolling windows of exactly `period` bars.** Sum TR and compute max high/min low across those same bars. Invalid OHLC bars null every window containing them; reset previous close so the next valid bar starts a fresh true-range run.

4. **Return null for zero price span.** When highest high equals lowest low, the ratio's denominator is zero. Returning 100 would imply a meaningful maximum-choppiness reading where the formula is undefined, so null is the safer defined behavior.

5. **Guard and bound numeric output.** Require finite positive sum(TR), span and ratio; compute the log ratio only when valid. Since sum(TR) is at least the full span, CHOP is theoretically 0–100; clamp floating-point boundary drift to that range.

No scratch consumer project was run. The formula, period minimum, first-bar TR, warm-up, flat span, invalid recovery, overflow, renderer and package checks verify behavior.

## Risks / Trade-offs

- [Risk] Windows beginning after an invalid bar have no prior close. → Seed their first TR with high-low.
- [Risk] Flat price span makes logarithmic division undefined. → Emit null and allow the next non-flat complete window to recover.
- [Trade-off] Naive rolling sums are O(period) per output. → Period is capped at 500 and data lengths are small enough; prefer clarity over incremental state complexity.

## Migration Plan

Register CHOP and tests, update README and minor changeset, verify the Playground and full package. Existing saved layouts need no migration.
