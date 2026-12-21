# Proposal

## Why

The chart has Bollinger Bands and standalone ATR but lacks an overlay channel that combines a moving average with volatility-based width. Keltner Channels provide that trend and range view directly over price.

## What Changes

- Add built-in Keltner Channels with EMA period 20, ATR period 10 and multiplier 2 defaults.
- Render upper, center and lower lines as price overlays; define warm-up and invalid-data behavior.
- Integrate with picker, settings, legend, layouts/templates, README and Playground.
- No public API or published manifest changes; package remains `@shiye515/trading-chart`. Add a minor changeset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: register and render Keltner Channels as a built-in price overlay.

## Impact

Affects built-in calculation/catalog, overlay/root tests, README and Playground. No new dependency or API prop.

## Non-Goals

- Additional smoothing, signals or alerts.
- Configurable price source or alternate volatility calculation.
- Changes to existing overlays or price-axis behavior.
