# Proposal

## Why

The built-in studies cover momentum, trend and volatility, but omit Pivot Points Standard, a common price-overlay study for prior-day support and resistance levels.

## What Changes

- Add daily Pivot Points Standard with P, R1–R3 and S1–S3 levels from the previous completed exchange-local calendar day.
- Show levels from the first bar of the next exchange-local day; the first day has no levels.
- Add catalog, calculation/overlay tests, README entry and a minor changeset.
- Package `@shiye515/trading-chart`: no new props or manifest fields.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Pivot Points Standard calculation and overlay behavior.

## Impact

Affects built-in indicator calculations, registry, picker, price-overlay pane, chart/package tests and documentation. No new dependencies.

## Non-Goals

- Weekly/monthly pivot periods or user-configurable calculation periods.
- Camarilla, Woodie or Fibonacci pivot formulas.
- Session-based pivot dates; grouping uses exchange-local calendar days.
