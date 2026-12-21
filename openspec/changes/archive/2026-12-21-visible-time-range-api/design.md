# Design

## Context

See the proposal and the component/package spec deltas. The chart stores a viewport in bar units, while `visibleTimeRange` translates between bar indexes and UTC timestamps. Grid time synchronization already calls a per-panel time-range setter.

## Goals / Non-Goals

**Goals:**

- Let React owners set a UTC visible window and observe pan/zoom/range requests.
- Preserve current local behavior when no range prop is supplied.
- Apply prop changes after data and plot geometry are ready, without an extra network request.

**Non-Goals:**

- Fetching missing history for a requested range.
- Persisting viewport ranges in chart layouts or changing grid sync defaults.

## Decisions

1. **Use `visibleTimeRange` as the controlled prop.** When supplied and mappable, it defines the display. Pan/zoom/grid requests report a candidate range; the scheduler restores the prop-derived viewport before drawing. This follows the existing `chartStyle`/`symbol` prop pattern rather than adding an imperative ref API.

2. **Make the callback independently useful.** With no range prop, the chart remains locally interactive and `onVisibleTimeRangeChange` observes actual range changes. With a prop, the callback carries requested changes and the parent opts in by updating the prop.

3. **Map through the active display-bar sequence.** `viewportForTimeRange` uses `barsRef`, so non-time-based styles such as Renko map to the same timestamps used by their viewport. The raw feed remains untouched.

4. **Apply external ranges after readiness.** A layout effect waits for plot dimensions and at least two display bars, maps the prop to a viewport, and stores that viewport for controlled interaction resets. If mapping fails, retain the current/default view. Do not request history implicitly.

5. **Export `TimeRange` from the package root.** Reuse the existing model type and declaration pipeline; add package type tests and a minor changeset. No new dependency.

## Risks / Trade-offs

- [Risk] Fractional or stale ranges may not map to a small loaded series. → Keep the current view without error or history fetch; the owner can supply a new range when data is ready.
- [Risk] A controlled parent ignores a requested range. → The display remains at the prop; this is the expected controlled-component contract.
- [Trade-off] The callback may fire at animation-frame frequency during a drag. → Coalesce requests through the existing scheduled draw frame.

## Migration Plan

Add public props and root type export, map incoming ranges and report requests in the existing draw scheduler, add unit/component/package tests, update README and a minor changeset, verify the existing Playground, and run the full gate plus strict OpenSpec validation. Playground behavior has not yet been verified.
