# Design

## Context

See the proposal and component/package spec deltas. The chart already computes the hovered display-bar index during its scheduled canvas draw. Grid crosshair synchronization supplies a UTC time to receiving panels and intentionally has no synchronized price coordinate. The active replay series is a prefix of the raw primary bars.

## Goals / Non-Goals

**Goals:**

- Report local crosshair time, raw primary bar and original price when available.
- Report the mapped bar for grid-synchronized vertical guides with no price.
- Keep callbacks aligned with the rendered crosshair and avoid exposing bars beyond Bar Replay's cursor.

**Non-Goals:**

- Moving or controlling the crosshair from React.
- Returning indicator values or changing existing crosshair rendering/synchronization.

## Decisions

1. **Use a typed event object.** `CrosshairMoveEvent` contains `time` in UTC milliseconds, the raw primary `bar`, and `price: number | null`. Returning only a bar was rejected because callers also need the pointer price; separate positional arguments were rejected because the event may grow without changing the callback signature.

2. **Emit from the scheduled draw path.** Build the event alongside the existing local/synchronized crosshair index mapping, then report it after an effective time, price or bar change. This coalesces high-frequency pointer input at the chart's render cadence. Computing it separately inside pointer handlers was rejected because it would duplicate bar mapping and miss synchronized crosshairs.

3. **Map display bars back to source data.** For transformed styles, map the displayed bar time to the nearest source bar at or before it in the current replay-visible primary series. Use the scene's inverse price scale only when the local pointer is in the main price pane; use `null` for other panes and time-only synchronized guides.

4. **Report clearing once.** Send `null` when an active local or synchronized crosshair is cleared; do not emit an initial `null` before any crosshair event. Keep a last-event ref to suppress duplicate redraw notifications.

5. **Export the event type from both package entry points.** Add ESM/CommonJS declaration tests and a minor changeset; no dependency or manifest change is needed.

## Risks / Trade-offs

- [Risk] Synthetic Renko times may fall between source bars. → Map to the nearest source bar at or before the displayed time and test it with replay/style coverage.
- [Risk] Pointer movement can generate frequent React callbacks. → Emit at scheduled draw cadence and suppress unchanged events.
- [Trade-off] Synchronized guides have no y coordinate. → Represent their price as `null` rather than inventing a price.

## Migration Plan

Add the event type and callback, derive events in the chart's scheduled draw, add local/synchronized/replay tests and package type checks, document a React usage example, add a minor changeset, then run `pnpm check` and strict OpenSpec validation. No scratch consumer was run during planning; package and behavior tests will verify the proposed contract during apply.
