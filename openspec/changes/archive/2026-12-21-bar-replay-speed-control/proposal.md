# Proposal

## Why

Bar Replay currently advances at a fixed one bar per second, which is too slow for long histories and too fast for inspecting dense short-interval data. Add selectable playback rates while keeping the default behavior familiar.

## What Changes

- Show a replay-speed selector while Bar Replay is active, with `0.25×`, `0.5×`, `1×`, `2×`, `4×` and `8×` options; default to `1×`.
- Advance one bar every `1000 / speed` milliseconds. Changing speed while playing applies to the next scheduled step; step and pause behavior stay unchanged.
- Keep the selected speed per chart instance across replay sessions; do not add it to saved layouts or the public component API.
- `@shiye515/trading-chart`: add a minor UI changeset; no manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: Bar Replay speed selection and timing.

## Impact

Affects Bar Replay timer state, the bottom toolbar, tests, README and a changeset.

## Non-Goals

- User-defined speed values, reverse playback or persistent workspace speed settings.
- Changing the loaded-bar or replay-cursor model.
