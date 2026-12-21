# Design

## Context

See `proposal.md` and the HMA delta. Existing indicators use integer Length inputs, aligned null outputs and line overlays on the shared price scale. Source closes are available as a time-aligned array.

## Goals / Non-Goals

**Goals:**

- Add `hullMovingAverage` with default length 9.
- Calculate a weighted moving average with larger weights for more recent values.
- Use rounded integer half and square-root component lengths.
- Preserve aligned nulls through each stage and render as a price overlay.

**Non-Goals:**

- Changing SMA, EMA or VWMA.
- Bands, signals or another pane.
- Public props or dependencies.

## Decisions

1. **Define WMA weights from oldest to newest as 1..n.** Divide the weighted sum by the triangular number `n(n+1)/2`. This gives the latest close the greatest influence. Equal weights were rejected because they would reduce the inner stage to SMA.

2. **Round component periods to nearest integer.** Use `max(1, round(length/2))` for half length and `max(1, round(sqrt(length)))` for root length. Flooring both was considered but can produce more aggressive rounding for odd/even boundaries. With default length 9 the stages use 5, 9 and 3 bars.

3. **Build stages from aligned finite arrays.** Compute short and full WMA, then the doubled-short-minus-full difference only where both are finite, followed by final WMA. A null at any stage remains a gap; this avoids compressing invalid history. Each stage naturally warms up using a complete window.

4. **Guard each window's arithmetic.** Non-finite products, weighted sums, denominator or output yield null for the affected WMA window. The next window is evaluated independently. No scratch consumer project was run; math and Playground tests will verify behavior.

5. **Reuse the shared price overlay line.** HMA directly compares to price, so use the existing overlay pane and price scale instead of a new oscillator pane.

## Risks / Trade-offs

- [Risk] Different platforms round half/root periods differently. → Specify nearest integer with minimum one and test odd and short periods.
- [Risk] Invalid closes propagate through multiple HMA stages. → Keep timestamps aligned and require each stage's complete period before resuming.
- [Trade-off] Naive WMA windows do repeated sums. → Period is capped at 500 and chart input is limited to the visible/current bars; no new dependency is needed.

## Migration Plan

Register HMA, add calculation/catalog/overlay tests, update README and minor changeset, verify Playground and full package. Existing layouts need no migration.
