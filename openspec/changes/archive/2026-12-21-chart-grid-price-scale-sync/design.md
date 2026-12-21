# Design

## Context

See proposal and price-scale sync delta. `TradingChart` stores manual endpoints in raw price units, and the grid already registers one controller per child and routes opt-in sync events to visible panels.

## Goals / Non-Goals

**Goals:**

- Propagate manual raw-price ranges after price-axis drags.
- Apply them only to visible same-symbol siblings.
- Preserve each receiver's axis mode, side, inversion and time viewport; reject non-positive ranges for log receivers.

**Non-Goals:**

- Syncing auto-scale toggles, axis modes, axis side, inversion, time views or differently named symbols.
- Adding dependencies or changing saved chart state formats.

## Decisions

1. **Filter in the grid using current symbol identity.** Extend the existing controller with `getSymbol()` and a one-way manual-range setter. This keeps same-symbol policy at the grid boundary and avoids copying ranges to instruments with different units.

2. **Broadcast from local axis drag only.** Publish the range produced by `dragPriceRange` while the source axis is actively dragged in cursor mode. Auto toggles and received ranges do not broadcast, which prevents loops and keeps synchronization intentional.

3. **Apply only the range field.** Receivers update `manualRange` while retaining their own mode, side and inverted settings. A log receiver ignores a range whose minimum is not positive instead of falling back to automatic scale.

4. **Keep the feature opt-in.** `syncPriceScale` defaults to false independently of crosshair, interval and time-scale sync.

## Risks / Trade-offs

- [Risk] A chart may switch symbol during an active axis drag. → The grid resolves the source and receiver symbols for each published range and filters by their current values.
- [Trade-off] Auto-scale and axis mode changes do not sync. → Keep this capability focused on explicit manual range dragging.

## Migration Plan

Extend the panel controller, add the prop and broadcast path, then test same-symbol, different-symbol, hidden and incompatible-log cases. Enable the prop in the Playground, document it, add a minor changeset and run the package gate. No data migration.
