# Design

## Context

See the proposal and time-axis context-menu delta. The existing time-scale menu already supports pointer-positioned rendering, Reset chart view and Go to date, and touch long-press sets its pointer coordinates.

## Goals / Non-Goals

**Goals:**

- Open the existing menu from right-clicks within the time-axis band.
- Keep price-axis and chart-body context menus mutually exclusive.
- Preserve existing touch long-press behavior and use shared menu keyboard/focus handling.

**Non-Goals:**

- Adding time-axis menu commands.
- Changing time-scale ticks, navigation, or saved view state.
- Intercepting right-clicks outside the chart axes and plot.

## Decisions

1. **Reuse the existing TimeScaleMenu.** Right-click provides viewport coordinates to the same state used by touch long-press; no second menu implementation is needed.

2. **Check the price axis first.** The existing price-axis handler keeps precedence. For the remaining points, use chart geometry to distinguish the time-axis band from the data plot; only valid time-axis points open TimeScaleMenu.

3. **Keep action semantics consistent.** Reset uses the existing reset callback; Go to date uses the existing dialog path. Both close the menu before their action takes effect.

## Risks / Trade-offs

- [Risk] Incorrect geometry boundaries could intercept plot or margin clicks. → Add boundary-focused root tests and preserve native behavior outside supported zones.
- [Risk] Menu state could overlap the chart-body or price-axis menu. → Close the other two states before opening TimeScaleMenu and test menu exclusivity.

## Migration Plan

Add the time-axis hit test, root tests, README note and a patch changeset, then run `pnpm check`. No public props or data migration are required.
