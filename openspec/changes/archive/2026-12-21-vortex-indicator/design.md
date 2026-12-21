# Design

## Context

See `proposal.md` and the Vortex delta. Existing true-range indicators validate high, low and close, return timestamp-aligned nulls for incomplete windows, and render multiple line plots in a shared pane.

## Goals / Non-Goals

**Goals:**

- Add Vortex Indicator with period 14 and +VI/−VI plots.
- Use positive/negative vortex movement normalized by the same rolling true-range sum.
- Require a prior valid bar for movement; reset prior OHLC after invalid bars.
- Render an autoscaled pane with a visible 1.0 guide and unclipped values above 1.

**Non-Goals:**

- ADX or trend-strength combination.
- Signal/crossover alerts.
- Custom periods per line or smoothing.

## Decisions

1. **Do not invent movement for the first bar.** The first valid bar in each run defines high, low and close references; it has TR=high-low but no vortex movement. The first complete window of `period` movements therefore appears after `period+1` valid bars. Seeding movement with zero was rejected because it changes the formula and biases the first window.

2. **Use classic vortex movement and true range.** For each bar after a valid prior bar, +VM is `abs(high-priorLow)` and −VM is `abs(low-priorHigh)`; TR is the maximum of high-low and both gaps from prior close. Sum each series over the same current-plus-prior `period-1` movement bars, then divide by their shared sum(TR). Do not clamp ratios; values above 1 are valid.

3. **Reset all references at malformed OHLC.** Require finite high, low and close, high≥low and close within [low,high]. An invalid bar clears prior references and creates null contributions; the next valid bar seeds references without movement.

4. **Return null for zero denominator and unsafe arithmetic.** A zero true-range sum makes the ratio undefined. Non-finite movement, sums, TR or ratios also null the paired outputs; later complete valid windows recover normally.

5. **Autoscale with 0 and 1 references.** Include both boundaries in the data range and draw one 1.0 guide. A fixed 0–1 scale was rejected to avoid clipping ratios above 1.

No scratch consumer project was run. Formula, first-bar alignment, thresholds, invalid recovery, overflow, renderer, Playground and package tests verify behavior.

## Risks / Trade-offs

- [Risk] First output begins one bar later than a convention that assigns a synthetic zero movement. → Specify the reference-only first bar and test exact warm-up.
- [Risk] A malformed bar can otherwise bridge unrelated price ranges. → Reset prior high/low/close and warm up from the next valid bar.
- [Trade-off] Ratios above 1 enlarge the pane scale. → Keep values visible and preserve the meaningful 1.0 reference.

## Migration Plan

Register Vortex, add math/pane/root tests, update README and minor changeset, verify Playground and full package. Existing layouts need no migration.
