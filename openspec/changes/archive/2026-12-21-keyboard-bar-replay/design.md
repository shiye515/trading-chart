# Design

## Context

See the proposal and modified Bar Replay controls spec. The plot's key handler already reserves arrow keys for crosshair movement when replay is inactive, while `stepReplay` advances and pauses the replay cursor. Replay uses a cursor index bounded by the loaded primary bars.

## Goals / Non-Goals

**Goals:**

- Route focused plot left/right keys to backward/forward one-bar Replay steps only while replay is active.
- Pause playback before keyboard stepping, prevent cursor underflow/overflow, and keep plot focus.
- Preserve normal crosshair arrow behavior outside replay and leave replay-start selection untouched.

**Non-Goals:**

- Global shortcuts outside the focused chart plot.
- Changing toolbar step semantics, replay speed or replay cursor persistence.

## Decisions

1. **Handle Replay before crosshair navigation in the existing plot key handler.** When a replay cursor is active and an unmodified left/right arrow is received, update it by the corresponding single index and pause. A new global listener was rejected because it could capture keys while the user is working elsewhere.

2. **Clamp at loaded data bounds.** Keep the cursor between zero and the final loaded bar. At an edge, prevent browser arrow navigation but leave the cursor and replay session unchanged. Exiting Replay remains an explicit toolbar action.

3. **Ignore arrows during Replay start selection.** Start selection is a deliberate pointer operation. Do not move the crosshair or silently choose a replay start from the keyboard.

4. **Keep existing crosshair behavior otherwise.** When Replay is inactive, continue the current visible-bar crosshair movement unchanged.

## Risks / Trade-offs

- [Risk] A stale replay callback could race playback pause. → Use the current replay index state and existing scheduled-timer cleanup so the keyboard step becomes the single next cursor position.
- [Trade-off] Arrow keys at a Replay boundary do not wrap or exit. → Keep chart navigation predictable and require the existing Exit control to leave replay.

## Migration Plan

Add focused plot key routing for active Replay, test backward/forward movement, pause-on-key, boundaries and selection-mode ignore, then run the existing keyboard crosshair tests and `pnpm check`. No public API, package type or documentation changes are required; behavior has not been run in a scratch project.
