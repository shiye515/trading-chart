# Design

## Context

See the proposal and component spec delta. The chart stores `barSpacing` and `rightOffset`; the bottom toolbar already contains Go to date, and Reset chart view already refits the default latest window. `viewportAfterUpdate` preserves live following when the view is at the latest end.

## Goals / Non-Goals

**Goals:**

- Offer a discoverable action only while the latest loaded display bar is outside the visible window.
- Move the current zoom to the latest end without changing bar spacing or the price scale.
- Reuse controlled-range and grid time-scale synchronization semantics.

**Non-Goals:**

- Loading future or missing history, resetting the price scale, or changing the interval.
- Altering Reset chart view's existing fit-all/default-view behavior.

## Decisions

1. **Show the action only when needed.** Derive visibility from the latest visible display-bar index, hide it during Bar Replay, and hide it when the series has no bars. An always-visible button was rejected to reduce bottom-toolbar clutter.

2. **Align the latest end while preserving scale.** Keep the current `barSpacing`, set the right offset to the chart's normal half-bar right margin, clamp against viewport bounds and redraw. Resetting to `fitLastBars` was rejected because it would change the user's zoom. Preserve the existing price-scale state.

3. **Reuse existing view-change paths.** Clear the selected range and crosshair, then schedule the draw. Publish the resulting visible UTC range when `syncTimeScale` is enabled; a controlled `visibleTimeRange` continues to report the request and remains the source of truth until the prop changes.

4. **Do not fetch history.** The action uses the newest currently loaded display bar only. Live-feed appends continue to use the existing latest-window update behavior once the view is aligned.

## Risks / Trade-offs

- [Risk] Derived styles can have fewer display bars than source bars. → Determine latest visibility from the active display-bar sequence used by the renderer.
- [Risk] A controlled range owner may decline the requested latest range. → Keep the action available while the controlled prop still excludes latest and follow the documented controlled-component behavior.
- [Trade-off] The action is hidden during Bar Replay. → Avoid suggesting the full-data latest view is available while replay intentionally truncates bars.

## Migration Plan

Add latest-window state and the toolbar action, test visibility and preserved zoom/price scale, verify controlled and grid-synced requests, update README and a minor changeset, then run `pnpm check` and strict OpenSpec validation. This behavior has not yet been run in a scratch project.
