# Design

## Context

See the proposal and Bar Replay spec delta. `TradingChart` currently schedules the next replay index with a one-second `setTimeout`; the bottom toolbar already owns the play/pause, step and exit controls.

## Goals / Non-Goals

**Goals:**

- Make replay cadence selectable and visible while replay is active.
- Preserve one-bar stepping, pause, end-of-data behavior and the current `1×` default.
- Keep speed local to one chart instance and reuse it for subsequent replay sessions.

**Non-Goals:**

- Exposing replay speed as a public prop or saving it in chart/grid layouts.
- Changing replay source bars, index semantics or history loading.

## Decisions

1. **Use a fixed internal speed set.** Provide `0.25×`, `0.5×`, `1×`, `2×`, `4×` and `8×`, with `1×` as the initial state. User-defined values are deferred to avoid extra validation and layout controls.

2. **Use a native select in the active replay toolbar.** It provides an accessible label and keyboard operation without adding another custom popup system. The select disappears when replay exits; the chart's selected value remains in state.

3. **Reschedule through the existing effect.** `replaySpeed` becomes a dependency of the replay timer effect and delay is `1000 / replaySpeed`. Changing speed cleans up the pending timeout and schedules the next step using the new rate. Single-step remains a direct paused index increment and does not use the timer.

## Risks / Trade-offs

- [Risk] A speed change near a timer boundary can discard the pending step. → The effect cleanup/restart applies the selected rate to the next scheduled step and never skips an index.
- [Trade-off] The speed preference is lost when the chart component unmounts. → Keep state per instance, matching other transient chart controls; do not add persistence without a separate request.

## Migration Plan

Add speed constants/timing tests, update the bottom toolbar and CSS, wire TradingChart state and fake-timer tests, update README and a minor changeset, verify the existing Playground, then run `pnpm check` and strict OpenSpec validation. The speed picker has not yet been verified in the Playground.
