# Design

## Context

See proposal and Fibonacci Time Zones delta. Drawing anchors store UTC timestamps and raw prices; chart rendering maps timestamps to fractional source-bar indices, then uses bar spacing for x coordinates. The mapping extrapolates through the chart's right-side blank area.

## Goals / Non-Goals

**Goals:**

- Calculate zones in source-bar-index space so weekends and irregular clock gaps do not distort their spacing.
- Reuse the existing two-anchor placement, selection, history, serialization and future x projection.
- Draw visible vertical guides with fixed Fibonacci index labels and support both forward and backward anchor direction.

**Non-Goals:**

- Calendar-day/session-based intervals or price projections.
- Custom ratio sets or styling controls.
- Rendering multiple overlapping zones for a zero-width anchor interval.

## Decisions

1. **Export the internal time-to-index mapping.** Reuse the same interpolation as pointer-to-anchor conversion; this keeps zones aligned with the chart's actual bar slots rather than duplicating timestamp math.

2. **Store only the two anchors.** Derive each zone index as `startIndex + ratio × (endIndex - startIndex)` at render and hit-test time. Interval and display-timezone changes therefore preserve anchor timestamps and recompute positions from current bars.

3. **Share zone-index geometry between rendering and hit testing.** Use `barCentreX` for source or projected indices, draw lines across the price plot, and clip lines at the plot boundary.

4. **Deduplicate coincident positions.** If both anchors map to the same fractional bar index, render only the origin zone instead of drawing all ratios on top of one another.

## Risks / Trade-offs

- [Risk] Future zones may lie outside the current viewport. → Keep projected indices beyond the data, rely on right-side chart spacing and clip visible guides to the plot.
- [Risk] Irregular data times may be mistaken for elapsed-time ratios. → Use the chart's source-bar index mapping, not UTC millisecond differences.
- [Trade-off] Prices do not affect zone placement. → Retain price values only as interactive anchor handles and state that explicitly.

## Migration Plan

Add the internal index helper and Fibonacci Time Zones geometry; wire renderer, hit testing, layout parsing, toolbar and Quick Search. Add drawing tests, README and patch changeset; verify in the Playground and run `pnpm check`. Older layouts are unchanged because they contain no Fibonacci Time Zones objects.
