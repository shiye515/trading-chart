# Proposal

## Why

Current overlays include moving averages and volatility bands, but not a channel based directly on recent price extremes. Donchian Channels show the highest high and lowest low over a lookback window, with their midpoint as a trend reference.

## What Changes

- Add built-in Donchian Channels with default length 20 and upper, midpoint, lower lines.
- Render the lines as a price overlay; return gaps for incomplete or invalid windows.
- Integrate with picker, settings, legend, layouts/templates, README and Playground.
- No public API or manifest change; add a minor changeset for `@shiye515/trading-chart`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register Donchian Channels calculation and overlay behavior.

## Impact

Affects built-in calculations/catalog, overlay and root tests, README and Playground. No new dependency or public props.

## Non-Goals

- Channel fills, trading signals or alerts.
- Alternate price sources or shifted channels.
- Changes to existing overlay indicators.
