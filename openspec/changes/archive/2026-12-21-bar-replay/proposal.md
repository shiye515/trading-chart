# Proposal

## Why

The chart currently displays the full loaded history, so users cannot inspect how a setup develops one bar at a time. Bar Replay provides a controlled historical playback for studying price action.

## What Changes

- Add a Bar Replay control to the bottom toolbar.
- Start from the leftmost currently visible bar, hide later bars, and provide play/pause, one-bar step and exit controls.
- Advance at one bar per second; pause automatically at the end of loaded data.
- Keep the selected interval and viewport; exiting restores the complete series and the viewport saved on entry.
- Package `@shiye515/trading-chart`: no props or manifest changes; add a minor changeset for the new built-in interaction.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add historical bar playback behavior and toolbar controls.

## Impact

Affects chart data presentation, toolbar controls, accessibility labels, and chart interaction tests. No dependencies added.

## Non-Goals

- Requesting additional historical data during playback.
- Changing datafeed subscriptions or persisted chart layouts.
- Variable playback speed, trade simulation or strategy execution.
