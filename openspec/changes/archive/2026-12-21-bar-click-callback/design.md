# Design

## Context

See the proposal and component/package spec deltas. `TradingChart` handles pointer-down/up for drawing, replay selection, axis operations and plot gestures, but does not expose a bar-click callback. The current crosshair event already defines the desired `time`, raw `bar` and nullable `price` payload.

## Goals / Non-Goals

**Goals:**

- Report completed Cursor-mode primary clicks/taps on loaded bars without changing chart state.
- Exclude gestures already owned by drawing, replay selection, axes and pan/zoom.
- Reuse the existing raw-source mapping for transformed styles and Replay.

**Non-Goals:**

- Order execution, selection state, drawing callbacks or grid click synchronization.
- Changing the existing double-click reset or context-menu behavior.

## Decisions

1. **Reuse the crosshair event shape.** Define `BarClickEvent` as an alias of `CrosshairMoveEvent`, with the same UTC `time`, raw primary `bar` and nullable original `price`. A duplicate interface was rejected because the click and hover payloads are structurally identical.

2. **Track one primary pointer gesture.** Record a candidate at pointer-down only for Cursor-mode plot input; cancel it on movement beyond the existing click tolerance, axis/drawing/replay-selection handling, or pointer cancellation. Emit from the completed click handler, not pointer-up, so drags and consumed drawing gestures do not look like clicks.

3. **Map through the active chart scene.** Use the plot-relative x position to find the nearest display bar, map its time to the raw source bar at or before it, and use the scene's inverse scale for price only within the main price pane. This preserves current style, session and Replay semantics.

4. **Keep the event observational.** Do not change crosshair, viewport, drawing state or grid synchronization when reporting a click. Existing crosshair movement continues to drive `onCrosshairMove` independently.

## Risks / Trade-offs

- [Risk] Drag or drawing gestures may also produce browser click events. → The pointer candidate is invalidated by movement and by handlers that consume the gesture; add tests for pan, drawing and Replay selection.
- [Risk] A transformed style may have synthetic display timestamps. → Reuse the crosshair source-time mapping and test raw-bar results.
- [Trade-off] A double click can produce its constituent click callbacks before the existing reset action. → Preserve native click semantics and keep double-click reset unchanged.

## Migration Plan

Add `BarClickEvent` and `onBarClick`, filter completed pointer click gestures, add local/indicator/Replay/drag/drawing tests, export and typecheck the public API in both module modes, update README and a minor changeset, then run `pnpm check` and strict OpenSpec validation. The click callback has not yet been verified in the Playground.
