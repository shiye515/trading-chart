# Proposal

## Why

The chart currently has no volume-at-price view. A Visible Range Volume Profile would let users compare where the loaded bars traded most within the current viewport, including a point of control and value area.

## What Changes

- Add a built-in `Volume Profile, Visible Range` overlay that recomputes from visible primary OHLCV bars as the viewport, interval, session or data changes.
- Default to 24 price rows and a 70% value area; allow both values to be edited and persisted through existing indicator settings/layouts.
- Estimate each bar's volume uniformly across the price rows intersecting its high/low range, split up/down volume by close direction, and render right-anchored profile bars, POC and value-area boundaries.
- `@shiye515/trading-chart`: add a built-in entry to the public indicator catalog; minor API addition with no manifest/dependency change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add a viewport-driven visible-range volume profile overlay.

## Impact

Affects built-in indicator registration/settings, visible-window profile calculation, overlay rendering/autoscale, tests, README and a changeset.

## Non-Goals

- Tick/trade-level volume reconstruction, lower-timeframe fetching, alerts or trading signals.
- Changing source data, viewport, price scale or storing profile bins in chart layouts.
