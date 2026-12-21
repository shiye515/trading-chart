# Design

## Context

See `proposal.md` and the AO delta. Built-in indicators return timestamp-aligned values, and the renderer supports histogram plots with a zero baseline.

## Goals / Non-Goals

**Goals:**

- Add AO with Fast/Slow defaults 5/34 and a single histogram plot.
- Derive median price from valid high/low values and subtract the slow SMA from the fast SMA.
- Require Fast < Slow; return null for incomplete/invalid windows and recover as each window becomes complete.
- Include zero in the signed histogram pane range.

**Non-Goals:**

- Dynamic rising/falling histogram colors or additional guides.
- Using a different price source or exponential averages.
- Changing existing SMA or chart histogram behavior.

## Decisions

1. **Use simple averages of median price.** Median price is `(high+low)/2`; calculate with `high/2 + low/2` to avoid overflow of the intermediate sum when the mathematical midpoint is finite. A non-finite resulting midpoint or invalid high/low makes windows containing the bar blank.

2. **Require Fast Length < Slow Length.** The AO is fast SMA minus slow SMA; equal or reversed periods are invalid and return blank values rather than silently changing the user's settings.

3. **Compute complete rolling windows independently.** For each bar calculate both simple averages from their respective last N valid median-price values. Preserve null alignment; once invalid bars age out of both windows, output resumes. The O(length) per-bar calculation is bounded by the existing 500-bar maximum and avoids poisoned incremental sums.

4. **Use a signed histogram pane.** Draw the single AO value around zero and autoscale including all finite values and zero. Dynamic rising/falling colors and the commonly used bar-to-bar color rule were deferred because the current plot type exposes a single static color.

No scratch consumer project was run. Formula, warm-up, gap recovery, invalid period ordering, flat data, overflow, renderer, root and package tests verify behavior.

## Risks / Trade-offs

- [Risk] A single static histogram color omits bar-to-bar momentum color changes. → Keep this scope to formula and zero-centered histogram; expose richer color semantics in a future renderer change.
- [Risk] Recomputing rolling windows is O(data × period). → Period is capped at 500, preserving clarity and reset correctness.
- [Trade-off] Invalid period order produces blank output. → Keep the fast/slow naming unambiguous and test the behavior.

## Migration Plan

Register AO and tests, update main specs/README and minor changeset, verify Playground and full package. Saved layouts need no migration.
