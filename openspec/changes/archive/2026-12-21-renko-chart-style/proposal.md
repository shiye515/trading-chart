# Proposal

## Why

The style menu currently covers fourteen chart styles, including Line Break and Heikin Ashi, but omits Renko. Renko is a common price-based view that reduces time-driven noise and is a visible gap in the chart-style set.

## What Changes

- Add `renko` to the style menu, renderer and exported `ChartStyle` union.
- Build wickless Renko bricks from source closes using the trailing ATR(14) available at each source bar. Continuations need one box; reversals need two boxes.
- Allow multiple bricks from one source interval while keeping timestamps strictly ascending and the last brick aligned to its source time. Omit intervals without bricks; carry source volume forward until bricks form; indicators continue using raw OHLCV.
- Add a minor changeset for `@shiye515/trading-chart`; no manifest or dependency changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add Renko style behavior and menu entry.
- `packaging/npm-package`: expose the `renko` ChartStyle type through ESM/CJS declarations.

## Impact

Affects `seriesStyles`, the chart renderer, style menu/icon, tests, README and package declaration tests.

## Non-Goals

- Kagi, Point & Figure, Range or Footprint styles.
- User-selectable traditional box sizes or ATR periods.
- Changing source bars or calculating indicators from Renko bricks.
