# Design

## Context

See `proposal.md` and the PVT delta. Existing cumulative studies use a zero starting value, null gaps and signed panes with an automatically scaled axis and zero baseline.

## Goals / Non-Goals

**Goals:**

- Add `priceVolumeTrend` with no input parameters.
- Start at zero on the first valid close/volume bar.
- Accumulate volume weighted by close-to-close percentage change.
- Preserve the cumulative value through invalid bars and reset it on arithmetic overflow.
- Render a single signed line in a separate pane.

**Non-Goals:**

- Session reset, moving-average smoothing or signals.
- Changes to OBV or Accumulation/Distribution Line.
- Alternate price or volume sources.

## Decisions

1. **Use prior close as the percentage reference.** For consecutive valid bars compute `volume × (close - previousClose) / previousClose`. The first valid bar has no reference and outputs zero. A zero previous close makes that transition undefined: emit null, retain the running total, and use the current close as the reference for the next bar. If a current close/volume is invalid, emit null, preserve the total and clear the prior-close reference; the next valid bar emits the retained total and establishes a new reference.

2. **Reset the cumulative sum on overflow.** A non-finite percentage change, volume contribution or updated total emits null and resets PVT to zero and prior close to null. The next valid bar reinitializes at zero. Carrying an infinite or unusable total forward was rejected.

3. **Validate close and volume only.** Require finite close and volume and nonnegative volume because high/low/open do not enter the PVT formula. Zero volume is valid and leaves the cumulative value unchanged.

4. **Reuse existing signed cumulative pane behavior.** Include zero in the data-scaled axis and draw the zero baseline. A fixed axis is inappropriate because cumulative PVT magnitude depends on the history length and instrument.

No scratch consumer project was run. Formula, invalid and zero-reference recovery, overflow reset, signed pane, root/layout, Playground and package tests will verify behavior.

## Risks / Trade-offs

- [Risk] A zero previous close makes the percentage change undefined. → Emit a gap and rebase future changes to the current close.
- [Risk] A malformed input can incorrectly bridge a price movement. → Clear only the previous-close reference while retaining the cumulative total.
- [Risk] Large finite values can overflow. → Null the bar and restart from a zero total.

## Migration Plan

Register PVT, add formula and pane tests, update README and minor changeset, validate Playground and package. Existing saved layouts need no migration.
