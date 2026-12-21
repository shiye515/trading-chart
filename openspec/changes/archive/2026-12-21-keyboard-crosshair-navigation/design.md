# Design

## Context

See the proposal and component spec delta. The focusable plot stage currently handles Escape and drawing deletion; horizontal arrow keys are unused there. Arrow keys on focused grid separators already resize splits. The chart's crosshair draw path already feeds `onCrosshairMove`, while pointer movement explicitly publishes UTC time to `syncCrosshair` siblings.

## Goals / Non-Goals

**Goals:**

- Move the existing crosshair one visible display bar at a time from the focused plot.
- Preserve the pointer price level when available and use the main-pane midpoint for the first keyboard move.
- Reuse the current callback and grid synchronization behavior without changing the viewport.

**Non-Goals:**

- Global chart shortcuts, up/down price movement, keyboard drawing or auto-panning beyond visible bars.
- Changing arrow-key behavior for focused menus, dialogs, axes or grid split separators.

## Decisions

1. **Handle keys on the focusable plot stage.** Keep navigation scoped to the chart plot and Cursor mode so browser and menu arrow-key behavior is not captured globally. ArrowLeft/ArrowRight are not used by the current plot handler; separator ArrowLeft/ArrowRight remain handled by their own focused buttons.

2. **Use the current viewport's visible display bars.** Derive the current snapped index from the local crosshair x; without a crosshair, use the latest visible index as the base. Apply one step in the requested direction, clamp to the visible index range, and place x at that display bar's center. Preserve the prior y or initialize it to the main-pane midpoint. Do not change bar spacing or right offset.

3. **Reuse scheduled crosshair effects.** Set the existing crosshair state and schedule a draw. The draw path will emit `onCrosshairMove`; when `syncCrosshair` is enabled, the key handler also publishes the selected display bar's UTC time to sibling panels. Drawing and measurement Escape handling remains higher priority; only an otherwise unhandled Escape clears the keyboard crosshair.

4. **Avoid new public API or dependencies.** This is a plot interaction change; add a minor changeset and tests. A global key listener was rejected because it could intercept arrow keys while focus is in menus, dialogs or split separators.

## Risks / Trade-offs

- [Risk] A display bar index can be fractional under zoom. → Round to the nearest visible bar and test the first/last visible boundaries.
- [Risk] A keyboard move could diverge from a grid-linked crosshair. → Publish the selected UTC time through the existing `syncCrosshair` context and test the receiving guide.
- [Trade-off] Keyboard navigation does not reveal bars outside the current viewport. → Keep the viewport stable and clamp at visible edges, matching the proposal's scope.

## Migration Plan

Add stage key handling, tests for direction, focus, drawing mode, boundaries, Escape and grid synchronization, update README and a minor changeset, then run `pnpm check` and strict OpenSpec validation. Keyboard behavior has not yet been run in the Playground.
