# Proposal

## Why

The plot is keyboard-focusable, but horizontal arrow keys do not navigate its crosshair. Add keyboard access so users can inspect adjacent bars without a pointer and reuse the existing crosshair callback and grid synchronization.

## What Changes

- In normal Cursor mode, `ArrowLeft` and `ArrowRight` move the crosshair one visible display bar at a time. With no crosshair, navigation starts from the latest visible bar and applies the requested direction. Movement stops at visible edges without changing the viewport.
- Preserve the current crosshair price level, or use the main-pane midpoint when no local crosshair is active. `Escape` clears the crosshair after existing drawing/measurement cancellation behavior.
- Keyboard moves SHALL update `onCrosshairMove` and broadcast the selected UTC time when `syncCrosshair` is enabled.
- `@shiye515/trading-chart`: visible behavior change with a minor changeset; no public API, manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: navigate the crosshair with the keyboard.

## Impact

Affects focused plot key handling, crosshair/grid tests, README keyboard guidance and a changeset.

## Non-Goals

- Up/down price movement, keyboard drawing or panning beyond the visible bars.
- Changing arrow-key behavior in menus, dialogs, price axes or grid split separators.
