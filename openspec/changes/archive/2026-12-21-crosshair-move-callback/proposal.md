# Proposal

## Why

`TradingChart` already draws and grid-synchronizes the crosshair, but a React owner cannot observe the hovered bar and price for an external quote or analytics panel. Add an event callback that reports the effective local or synchronized crosshair.

## What Changes

- Add optional `onCrosshairMove` with a nullable `CrosshairMoveEvent` containing UTC millisecond time, raw primary `Bar` and raw price when available.
- Report `price: null` for vertical-only synchronized crosshairs or pointers outside the main price pane; report `null` when the crosshair clears.
- Export `CrosshairMoveEvent` through ESM and CommonJS declarations.
- `@shiye515/trading-chart`: public API change with a minor changeset; no manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: expose local and synchronized crosshair data.
- `packaging/npm-package`: expose the callback and event type declarations.

## Impact

Affects `TradingChart` props and drawing updates, public type barrels, unit and package type tests, README and a changeset.

## Non-Goals

- Controlling or moving the crosshair from React.
- Returning indicator series values or changing existing grid synchronization.
