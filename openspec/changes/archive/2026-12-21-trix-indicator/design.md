# Design

## Context

See `proposal.md` and the TRIX delta. The built-in EMA helper uses full-period SMA seeds and emits aligned nulls, restarting after source gaps. The signed pane renderer automatically includes zero and draws its baseline.

## Goals / Non-Goals

**Goals:**

- Add `trix` with EMA length 18 and signal length 9 defaults.
- Apply three cascaded EMA stages to close, calculate one-bar percentage change, and smooth TRIX into a signal line.
- Return null during each warm-up, for zero previous triple EMA and after invalid source gaps.
- Render TRIX and signal in a separate signed pane with zero baseline.

**Non-Goals:**

- Histogram output or other plots.
- Changes to EMA, PPO, MACD or ROC.
- Percent-formatted axis labels, fixed bounds or extra guide lines.

## Decisions

1. **Reuse the existing EMA helper for all three stages.** `EMA(EMA(EMA(close, length), length), length)` uses the same SMA seed and null-gap behavior as other built-ins. A separate smoothing implementation was rejected to avoid seed divergence.

2. **Require a finite nonzero prior triple EMA.** Compute `100 × (current - previous) / previous`; if the previous value is zero or any intermediate is non-finite, TRIX is null for that bar. The current triple EMA remains the reference for the next bar, allowing a zero reference to recover on the following change.

3. **Smooth only contiguous valid TRIX values.** Use EMA(signal) over the aligned TRIX array. Nulls restart signal warm-up using the existing helper; no missing values are skipped.

4. **Keep two line plots on a signed auto-scale.** TRIX and signal are not clamped. The signed pane includes zero and its zero baseline; an additional histogram was excluded because it was not part of the requested output.

Scratch consumer project not run. Formula, staged warm-up, gap recovery, renderer, root, Playground and package tests verify behavior.

## Risks / Trade-offs

- [Risk] Cascaded EMA seeds delay the first TRIX value. → Specify staged warm-up and test the first available sample.
- [Risk] Zero previous triple EMA leaves one TRIX gap. → Reuse the current value as the next reference; signal restarts from the next valid TRIX.
- [Trade-off] Signal length adds another warm-up period. → Keep the conventional default and expose it as an input.

## Migration Plan

Register TRIX and its tests, add signed pane routing, update README and minor changeset, validate Playground and full package. Existing layouts need no migration.
