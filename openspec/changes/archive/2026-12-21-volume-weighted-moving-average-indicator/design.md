# Design

## Context

See `proposal.md` and the VWMA delta. Existing built-ins expose configurable integer periods and line overlays sharing the price scale. VWMA uses close and volume over a finite rolling window.

## Goals / Non-Goals

**Goals:**

- Add `vwma` with a default length of 20 as a price overlay.
- Calculate rolling weighted-close sum divided by rolling volume sum.
- Emit null for incomplete, invalid, zero-volume or non-finite windows.

**Non-Goals:**

- Session cumulative VWAP or alternate price sources.
- Band, fill or signal outputs.
- Changes to SMA/EMA or volume-pane behavior.

## Decisions

1. **Use close-weighted volume.** For each complete window, compute `sum(close × volume) / sum(volume)`. This differs from VWAP because it is a rolling moving average, not a session-reset cumulative calculation.

2. **Evaluate windows independently.** Validate every window for finite close and volume and nonnegative volume. A bad bar invalidates only windows containing it; later windows recover as soon as the bad bar leaves the lookback. Skipping bad bars inside a window was rejected because it would change the lookback duration.

3. **Treat zero total volume as unavailable.** If the sum of volume is zero, emit null rather than 0 or a fallback average. This avoids inventing a price when no traded volume weights the window.

4. **Guard overflow locally.** If any `close × volume`, sum or division result is non-finite, only that window is null. Other windows are computed independently so one extreme bar does not poison unrelated periods.

5. **Reuse the price-overlay line renderer.** Register a single line plot and a Length input normalized to 1–500. A separate pane was rejected because VWMA is directly comparable to the price axis.

No scratch consumer project was run. Formula, invalid/zero/overflow windows, root settings/layout, Playground and package tests provide verification.

## Risks / Trade-offs

- [Risk] Very large finite close and volume can overflow their product. → Reject that window if intermediate arithmetic is non-finite.
- [Risk] Zero-volume windows have no meaningful weighted average. → Return null and recover on a later positive-volume window.
- [Trade-off] Invalid bars cause rolling-window gaps. → Preserve exact lookback semantics instead of compressing time.

## Migration Plan

Register VWMA, add formula/overlay tests, update README and minor changeset, verify Playground and full package. Existing layouts need no migration.
