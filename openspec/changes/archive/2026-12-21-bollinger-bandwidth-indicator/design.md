# Design

## Context

See `proposal.md` and the Bandwidth delta. Existing Bollinger Bands and %B use rolling closes with population deviation and a configurable multiplier; the renderer supports autoscaled panes and a zero baseline.

## Goals / Non-Goals

**Goals:**

- Add Bandwidth with Length 20 and Deviation 2.
- Express full band width as a percentage of the middle band.
- Keep complete-window alignment, null invalid/zero-middle cases and return zero for a flat band around a nonzero mean.
- Render an autoscaled separate pane containing a zero baseline.

**Non-Goals:**

- Changing existing Bollinger studies.
- Signal lines, guides, alerts or clipping.
- Enforcing positive prices; preserve the mathematical sign for negative middle bands.

## Decisions

1. **Use the existing population-deviation convention and inputs.** Calculate a rolling mean, population variance, standard deviation and multiplier spread matching Bollinger Bands. Recomputing locally was chosen over altering the existing overlay's public output or coupling Bandwidth to another active study instance.

2. **Calculate `100 × 2 × deviation × standardDeviation / mean`.** This is exactly `(upper-lower)/middle × 100`. A zero-width band yields 0 when the mean is nonzero. A zero middle is undefined and yields null; do not use `abs(mean)`, which would change the conventional formula.

3. **Check intermediate finiteness and retain the raw sign.** Null invalid close windows or any non-finite sum, variance, width or percentage. Do not clamp the output; autoscale includes zero and all finite values, including negative values when prices are negative.

4. **Use a zero-inclusive pane.** Extend the data range to include zero and draw the baseline. No 0–100 fixed range applies because Bandwidth is unbounded.

No scratch consumer project was run. Formula, flat/zero mean, invalid windows, overflow, renderer, root, Playground and package tests verify behavior.

## Risks / Trade-offs

- [Risk] A zero middle makes the percentage undefined. → Emit null.
- [Risk] Extreme closes can overflow population variance. → Check every intermediate for finiteness.
- [Trade-off] Negative mean produces a negative percentage. → Preserve the stated formula rather than silently substituting absolute value.

## Migration Plan

Add Bandwidth and tests, update catalog/docs and minor changeset, verify Playground and full package. Existing layouts need no migration.
