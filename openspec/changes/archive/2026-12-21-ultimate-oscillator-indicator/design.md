# Design

## Context

See `proposal.md` and the UO delta. The chart's bounded oscillator renderer already supports fixed 0–100 ranges and 30/70 guides; UO needs rolling buying-pressure and true-range sums across three horizons.

## Goals / Non-Goals

**Goals:**

- Add `ultimateOscillator` with configurable periods 7/14/28.
- Use fixed weights 4/2/1 and output a single 0–100 line.
- Reset true-range reference across malformed OHLC and require each complete period to warm up.
- Render with 30/70 guides in a separate pane.

**Non-Goals:**

- User-configurable weights or additional signal line.
- Changes to ATR or other oscillators.
- Strategy signals or alerts.

## Decisions

1. **Use previous close for buying pressure and true range.** For ordinary bars, `BP = close - min(low, previousClose)` and `TR = max(high, previousClose) - min(low, previousClose)`. At the first bar of each valid run, use `BP = close - low` and `TR = high - low`, making the starting bar a full sample rather than dropping it.

2. **Use current bar plus prior `period-1` bars.** For each period calculate rolling `sum(BP) / sum(TR)` independently, then combine with fixed weights 4/2/1 and multiply by 100/7. Periods remain configurable integer inputs normalized to 1–500.

3. **Treat zero true-range sum as a zero component ratio.** This yields 0 for a fully flat market rather than NaN; other nonzero-window ratios are still combined normally. A null result would prevent a bounded oscillator from displaying in a flat market.

4. **Reset on invalid OHLC.** A bar must have finite high/low/close, high ≥ low and close within the range. Invalid bars null every rolling window containing them and reset previous close; the next valid bar begins a new sequence with high-low TR and close-low BP.

5. **Guard every intermediate.** Non-finite BP/TR, rolling sums or ratio yields null at that bar. Windows are evaluated independently, so an arithmetic failure does not poison unrelated later windows.

No scratch consumer project was run. Formula, multi-period warm-up, invalid/reset, renderer, root/layout, Playground and package tests verify behavior.

## Risks / Trade-offs

- [Risk] Omitting first-bar movement shifts warm-up and ratio. → Explicitly include the first valid bar with high-low TR and close-low BP.
- [Risk] Flat windows have no denominator. → Define the component ratio as zero.
- [Trade-off] Three windows overlap and a bad bar creates gaps in all windows that contain it. → Preserve exact rolling time spans rather than skipping invalid bars.

## Migration Plan

Register the UO calculation and pane tests, update README and minor changeset, validate Playground and full package. Existing layouts need no migration.
