# Design

## Context

See `proposal.md` and the CMF delta. The built-in catalog already includes Accumulation/Distribution Line and Chaikin Oscillator, and the pane renderer supports signed lines with a zero baseline.

## Goals / Non-Goals

**Goals:**

- Add `chaikinMoneyFlow` with default period 20.
- Calculate rolling money-flow volume divided by rolling volume.
- Use close location within each high-low range; a flat range contributes zero.
- Show a single signed line in a separate pane with an auto-scaled axis that includes zero.

**Non-Goals:**

- Modifying ADL or the Chaikin Oscillator.
- Fixed bounds, threshold guides or additional signal plots.
- Session-reset or cumulative flow.

## Decisions

1. **Use the standard close-location multiplier.** For non-flat bars, compute `((close-low)-(high-close))/(high-low)` and multiply by volume. Flat bars use multiplier zero while their nonnegative volume still contributes to the denominator. This preserves the standard range weighting instead of excluding flat bars.

2. **Require complete valid rolling windows.** Every bar must have finite high, low, close and volume; volume must be nonnegative; high ≥ low; close must lie within the bar's range. An invalid bar nulls all windows containing it, then values recover when it leaves the period. Skipping invalid bars was rejected because it compresses the lookback.

3. **Require positive rolling volume.** A zero denominator emits null, not zero or a fallback. This makes the ratio undefined when the window contains no volume.

4. **Guard each window's arithmetic.** Non-finite multiplier, money-flow volume, sums or ratio null only that window. Other windows are recomputed independently; a numerical failure does not contaminate future windows.

5. **Use a separate signed pane.** CMF is a bounded-by-formula oscillator, but its signed axis should fit the visible values and include zero; fixed [-1, 1] bounds and additional guides were excluded to reuse the existing signed indicator pane behavior.

No scratch consumer project was run. Formula, invalid and overflow windows, signed-pane rendering, root/layout, Playground and package tests provide verification.

## Risks / Trade-offs

- [Risk] Invalid OHLCV can create a misleading flow ratio. → Require complete valid windows and recover only when invalid bars expire.
- [Risk] Zero total volume makes CMF undefined. → Emit null.
- [Trade-off] A data-scaled axis can show only a subset of the theoretical [-1, 1] range. → Always include zero and keep the plotted ratio unclamped.

## Migration Plan

Register CMF, add calculation and pane tests, update README and minor changeset, validate Playground and the full package. Existing saved layouts need no migration.
