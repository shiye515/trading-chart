# Proposal

## Why

Fixed-period moving averages smooth all price changes at one rate. Kaufman's Adaptive Moving Average adjusts its smoothing according to directional efficiency, following trends more closely and reducing noise during sideways movement.

## What Changes

- Add overlay KAMA with defaults: ER Length 10, Fast 2, Slow 30.
- Seed each valid run with an SMA over a complete ER-length close window, then adapt with squared smoothing constant from the efficiency ratio.
- Restart warm-up after invalid close data; return null for unsafe arithmetic or invalid fast/slow ordering.
- Update built-in catalog, README, Playground and tests.
- Package `@shiye515/trading-chart`: adds a built-in study, with no props or manifest changes. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add KAMA calculation and overlay behavior.

## Impact

Affects the indicator registry/calculation, root/package tests and README. No new dependencies.

## Non-Goals

- Changing existing SMA, EMA or HMA behavior.
- Adding signal lines, alerts or strategies.
- Exposing separate price-scale or pane settings.
