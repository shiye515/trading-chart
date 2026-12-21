# Proposal

## Why

Bar Replay currently supports stepping only through a toolbar control. When the chart plot has keyboard focus, users cannot advance or rewind the replay cursor without moving focus to the toolbar.

## What Changes

- In active Bar Replay, use the plot's left/right arrow keys to move the replay cursor exactly one loaded bar backward/forward.
- Arrow-key stepping SHALL pause playback first, preserve focus on the plot and keep the cursor within the replay's loaded range.
- Outside active replay, keep the existing arrow-key crosshair navigation behavior; during replay selection, arrow keys SHALL not choose a bar.
- No public API, manifest or dependency changes; `@shiye515/trading-chart` adds no changeset for this internal keyboard interaction.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add keyboard stepping to active Bar Replay controls.

## Impact

Affects plot key handling and `TradingChart` interaction tests. No package export or README API change is required.

## Non-Goals

- Changing playback speed, toolbar controls, crosshair navigation outside Replay or Bar Replay start selection.
- Adding global keyboard shortcuts when the chart plot does not have focus.
