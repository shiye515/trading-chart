# Design

## Context

See the proposal and component delta. Drawings store UTC time/raw-price anchors and already support multi-click placement, endpoint/body editing, history, object-tree state and layout validation. Volume Profile already has a pure OHLCV row allocator used by the visible-range study renderer. The fixed profile differs by selecting source bars from two persisted time anchors instead of the current viewport.

## Goals / Non-Goals

**Goals:**

- Reuse the drawing-object lifecycle for selection, endpoint editing, lock/hide, Undo/Redo and layouts.
- Share the existing Volume Profile allocator and OHLCV estimation behavior.
- Keep the selected time range fixed as the viewport pans and recompute against raw source bars.

**Non-Goals:**

- An independent indicator instance, editable bin-count/value-area controls or a separate pane.
- Fetching missing history for the drawing or changing chart scale/viewport.

## Decisions

1. **Represent the fixed profile as a two-anchor drawing type.** Add `fixedRangeVolumeProfile` to the drawing union and the prediction/measurement menu. The first click starts a pending multi-anchor preview; the second click on a distinct bar commits two UTC time/raw-price anchors. Same-bar placement is rejected. A separate floating study state was rejected because layouts/history/object-tree already manage drawing objects.

2. **Reuse the profile calculation without altering `DrawingObject`.** At render time, order the two anchors by time, select inclusive raw primary bars in that interval and call `calculateVisibleVolumeProfile` with 24 rows and 70% value area. Keep these defaults fixed in this first tool. No extra persisted fields are needed, avoiding a version change to drawing serialization.

3. **Render in the main plot at the later endpoint.** Use the current `scene.y` for price rows, clip to the plot, and right-anchor the profile at the later endpoint's x coordinate. Limit its width to 30% of the plot and no farther left than the earlier endpoint; this keeps a panned-out-of-view drawing anchored while avoiding unrelated chart bars. Use existing theme up/down volume colors and distinguish the POC and value-area boundaries.

4. **Reuse ordinary anchor editing.** Editing either handle changes only that endpoint's UTC time/raw price; the profile bar interval is recalculated in chronological order, so dragging handles past each other does not reverse the selected range. Body movement shifts both anchors through existing drawing edit mechanics. Layout validation recognizes exactly two anchors.

5. **Add a Quick Search drawing command and standard lifecycle coverage.** Register the tool under Drawings search results and retain existing symbol/source cleanup, undo/redo and layout paths. A separate dialog is unnecessary because the profile inputs have no user-editable values in this version.

## Risks / Trade-offs

- [Risk] The profile is an OHLCV estimate rather than trade-level volume at price. → Share the same allocation implementation and documentation as the Visible Range study.
- [Risk] An endpoint may fall outside loaded source history. → Keep the drawing and anchor positions; render the currently overlapping bars only and show no profile when none overlap.
- [Trade-off] A profile can overlap candles near the later endpoint. → Keep it translucent and bounded between the two anchors and 30% of plot width instead of reserving layout space.

## Migration Plan

Add the drawing type/menu/quick-search entry, multi-click commit and endpoint hit/edit integration; extend layout validation to two anchors. Reuse the visible-range profile calculator in the drawing renderer with interval-filtered raw bars. Add calculator/render/picker/Quick Search/history/layout/source-cleanup tests, document the fixed-range tool and estimate, add a minor changeset, and run `pnpm check` plus strict OpenSpec validation. No scratch project has been run.
