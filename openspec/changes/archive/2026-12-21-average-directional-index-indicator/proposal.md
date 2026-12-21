# Proposal

## Why

The chart has trend overlays and bounded oscillators but does not yet show directional movement strength. Average Directional Index (ADX) adds trend-strength measurement together with +DI and −DI direction lines.

## What Changes

- Add built-in ADX, +DI and −DI with a default Wilder period of 14.
- Display three lines in a fixed 0–100 pane with a 25 reference level and zero baseline.
- Specify directional movement ties, Wilder seeding, flat ranges and reset/recovery after invalid OHLC.
- Integrate with picker, layouts/templates, README and Playground.
- Package: `@shiye515/trading-chart`; no public props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add ADX/DI calculation and bounded-pane behavior to built-in indicators.

## Impact

Affects indicator calculation/catalog, pane rendering, root/package tests, README and Playground. No new dependencies.

## Non-Goals

- ADXR, alerts, scanning or strategy signals.
- Changes to ATR or existing indicator calculations.
- Fixed DX smoothing options or custom threshold controls.
