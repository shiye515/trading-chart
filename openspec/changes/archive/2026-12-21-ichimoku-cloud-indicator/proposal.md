# Proposal

## Why

The current demo playlist omits a major built-in trend indicator: Ichimoku Cloud. Adding it gives users a multi-line trend view that combines conversion/base lines, a forward-shifted cloud and a lagging close line.

## What Changes

- Add a built-in Ichimoku Cloud indicator with configurable conversion, base, span B and displacement lengths (defaults 9/26/52/26).
- Calculate Tenkan-sen, Kijun-sen, Senkou Span A/B and Chikou Span from valid OHLC bars; display the cloud with bullish/bearish fill and preserve leading/trailing displacement.
- Register the indicator in the picker, configure dialog and Quick Search; persist input values in layouts.
- `@shiye515/trading-chart`: feature addition with a minor changeset; no package manifest or public named type changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `components/trading-chart`: add the built-in Ichimoku Cloud calculation, controls and rendering.

## Impact

Affects built-in indicator definitions, renderer support for cloud fill and shifted points, indicator picker/settings/Quick Search, layouts, tests and README.

## Non-Goals

- Trading signals, alerts, strategy execution or market forecasts.
- Changing source bars or the chart's viewport to accommodate forward projections.
