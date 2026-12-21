# Design

## Context

See proposal and time-scale synchronization delta. The chart model already converts between a viewport and a UTC `TimeRange`, and can construct a viewport for that range against a separate bar series.

## Goals / Non-Goals

**Goals:**

- Synchronize horizontal time windows from pointer drag and wheel zoom in the normal cursor plot.
- Map the same UTC window through each visible chart's own data and plot width.
- Avoid feedback loops when a receiver applies a remote range.

**Non-Goals:**

- Syncing price scales, interval changes, range-tab durations, replay, drawings or touch gestures.
- Forcing a chart to load unavailable historical bars.

## Decisions

1. **Reuse `visibleTimeRange` and `viewportForTimeRange`.** The source publishes the current UTC window after an actual pan or wheel zoom; a receiver derives a viewport using its own series and plot width instead of sharing bar indexes or spacing.

2. **Keep range application one-way.** Grid controllers expose `setSyncedTimeRange`; receiving charts update their viewport and redraw but never publish the received range. This prevents rebroadcast loops.

3. **Broadcast only from local user gestures.** Normal cursor panning and wheel zoom publish ranges. Range tabs, zoom-selection tools, axes and programmatic data updates do not initiate sync.

4. **Skip unavailable ranges.** If a receiver has too little history or the requested range cannot form a valid viewport, keep its current view; do not fetch or pan to synthetic data.

5. **Make synchronization opt-in.** `syncTimeScale` defaults to false, independent of `syncCrosshair` and `syncInterval`.

## Risks / Trade-offs

- [Risk] Different intervals or sessions can produce slightly different visible endpoints. → Align UTC time ranges, then map through each chart's own bars and existing viewport limits.
- [Trade-off] Touch gestures and range-tab duration are not linked. → Keep scope limited to desktop cursor pan and wheel zoom; defer touch-specific synchronization.

## Migration Plan

Extend the panel controller context with time-range publish/apply methods, add the `syncTimeScale` prop, and publish after pan/wheel viewport mutations. Add grid and real-chart tests, enable it in the Playground and document the opt-in API. Run `pnpm check`; no storage schema changes.
