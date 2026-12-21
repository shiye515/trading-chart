# Design

## Context

See proposal and chart-grid interval-sync delta. `TradingChart` already routes interval-menu and range-tab requests through local selection callbacks, while the grid's panel context currently broadcasts crosshair time.

## Goals / Non-Goals

**Goals:**

- Propagate interval requests from either interval UI to visible sibling panels.
- Preserve each panel's symbol, datafeed and independent chart state.
- Preserve React controlled interval semantics and prevent rebroadcast loops.

**Non-Goals:**

- Synchronizing range-tab duration, visible time range, symbol, style or indicators.
- Updating hidden panels or changing the selected grid layout.

## Decisions

1. **Extend the existing panel controller context.** Register a `setIntervalFromGrid` method alongside crosshair and workspace methods. The grid broadcasts to visible siblings and excludes the source. A receiver calls its local interval selection with broadcasting disabled.

2. **Broadcast at the selection boundary.** Header interval selections and bottom range-tab selections both publish their requested interval after validating local availability. The range-tab duration remains local; only its interval is shared.

3. **Respect controlled intervals.** When a receiving chart is controlled, use its existing `onIntervalChange` callback and wait for its owner to update the prop. Uncontrolled charts update their internal interval and request bars from their own datafeed.

4. **Keep synchronization opt-in.** Default `syncInterval` to false. Static-data panels whose interval controls are disabled ignore synchronized requests.

## Risks / Trade-offs

- [Risk] A controlled panel's owner may ignore the callback. → Keep the displayed interval governed by its controlled prop and document that behavior.
- [Trade-off] Synchronized intervals do not synchronize the source range-tab duration. → Keep the capability focused on interval selection; viewport linking is separate.

## Migration Plan

Add the optional prop and controller methods, test both interval-menu and range-tab requests, and verify controlled, static and hidden panels. Enable interval sync in the Playground, document the prop, add a minor changeset and run `pnpm check`.
