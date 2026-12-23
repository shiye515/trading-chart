# Design

## Context

See proposal.md and the spec delta for visible behavior. The toolbar and `DrawingState` currently expose a boolean Magnet toggle. Pointer-to-anchor conversion snaps the nearest visible bar's nearest OHLC value only when it is within 8 CSS pixels. Creation and anchor editing both use this converter; whole-object movement uses a delta translation and will remain unchanged.

## Goals / Non-Goals

**Goals:**

- Represent Off, Weak and Strong modes in chart drawing state.
- Keep Weak's current 8 CSS px tolerance and enable Strong's unconditional nearest-OHLC snap.
- Make current mode and choices accessible in the left toolbar.

**Non-Goals:**

- Snap whole-object translation, crosshair, indicator or Bar Replay positioning.
- Change OHLC tie-breaking, the Weak tolerance or layout schema.

## Decisions

1. **Replace the boolean with a three-value mode.** Use `off`, `weak` and `strong`, initialized to Off. A boolean with a second strength flag was rejected because it permits contradictory states and cannot directly express the selected menu item.

2. **Use a radio menu attached to the Magnet toolbar button.** The button indicates whether a snapping mode is active and opens mutually exclusive Off/Weak/Strong choices. A click-to-cycle button was rejected because it hides the available modes and is harder to select deterministically with assistive technology.

3. **Pass the mode to pointer-to-anchor conversion.** Off returns pointer price; Weak reuses the existing 8 CSS px threshold; Strong picks the nearest of the visible bar's OHLC prices regardless of vertical distance. Both placement and handle dragging use the mode. Existing body drags continue translating all anchors by the pointer delta.

4. **Keep the mode in transient drawing state only.** It is not added to layout serialization or per-object settings, so no migration is needed. Off remains the initial value, matching the current default.

## Risks / Trade-offs

- [Risk] Strong mode can pull a point to a distant wick and make precise free placement difficult. → Expose Off and Weak as explicit radio choices and keep Off as the default.
- [Risk] A three-item menu can change toolbar focus behavior. → Reuse the existing accessible Menu primitive and test keyboard selection, focus return and mode announcement.
- [Trade-off] Magnet mode stays component-instance state. → This matches current state behavior and avoids modifying chart layouts.

## Migration Plan

Replace the boolean mode in `DrawingState`, toolbar props and TradingChart callbacks. Extend the coordinate conversion and tests for Off/Weak/Strong, then add chart-level tests for create, anchor edit, body movement and menu accessibility. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. The referenced behavior was checked against the published support description, but no separate scratch consumer project was run; UI and snapping behavior will be verified in the existing test suite.
