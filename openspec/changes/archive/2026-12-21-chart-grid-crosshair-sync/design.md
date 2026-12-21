# Design

## Context

See proposal and crosshair synchronization delta. Each `TradingChart` already owns a local `{x,y}` crosshair and computes the legend from the bar beneath it. The grid has a per-panel controller context used for workspace capture and restore.

## Goals / Non-Goals

**Goals:**

- Broadcast UTC bar times only among currently visible panels.
- Render a synchronized vertical guide and update receiving chart legends without changing their price axes or viewport.
- Leave ordinary single-chart behavior and touch tracking unchanged.

**Non-Goals:**

- Synchronizing pointer y/price, viewport, replay or drawing interactions.
- Synchronizing hidden panels or propagating pointer moves from touch tracking.

## Decisions

1. **Extend the existing panel controller context.** Each chart registers a method that accepts a synchronized UTC time (or null), and its panel scope reports local pointer time to the grid. The grid fans updates out to visible sibling controllers, excluding the source panel.

2. **Snap time independently in every receiver.** Find the nearest local bar to the UTC time and map it through that chart's current viewport. If the time is outside its visible plot, hide the guide instead of shifting the view.

3. **Keep the external guide separate from local pointer state.** Pass a vertical-only guide position to the overlay renderer when the receiver has no local pointer crosshair. Local pointer movement continues to own the full crosshair and price readout.

4. **Sync only normal mouse/pen cursor movement in the plot.** Axis operations, drawing/pan gestures, pointer leave and `syncCrosshair={false}` clear the broadcast. This avoids coupling crosshair sync to drawing and navigation semantics.

## Risks / Trade-offs

- [Risk] Different intervals may not contain an exact matching bar. → Snap to the nearest visible local bar and use its own time/legend values.
- [Trade-off] Touch crosshair and synchronized cross-panel navigation are not included. → Keep synchronization opt-in and leave touch gestures local.

## Migration Plan

Add a tested time-to-index/plot-coordinate helper, extend overlay input with a vertical-only synchronized guide, then add panel time broadcasting and the optional prop. Enable it in the Playground for acceptance, document the opt-in behavior and add a minor changeset. Run `pnpm check`.
